/* Registre des enjeux (ADR 0116, décisions du RSSI du 29/11/2026) : sens d'un enjeu (favorable, défavorable) repris par le
   SWOT de chaque processus (externe favorable → opportunité, externe défavorable → menace, sans sens : absent), et
   risques et pistes de progrès rattachés à l'enjeu dont ils découlent (traçabilité ISO/IEC 27001 4.1 → 6.1), affichés
   par le PESTEL. Réglages par périmètre dans `settings`, sous verrou, journal d'audit ; droits : modifier le pilotage et
   accès en écriture au périmètre ; fiches rattachées lues par la porte (registres restreints). Données fictives. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { SwotFiches, type EnjeuPestel, type VuePestel } from '@suivi/shared';
import { DEFAULT_SMSI } from '../src/grc/core.js';
import { Agent, createTestApp, login, makeUser, seedState, type TestApp } from './helpers.js';

let t: TestApp, admin: Agent, contributeur: Agent, lecteur: Agent, lectureSeule: Agent, horsPerimetre: Agent;
let autre: string, processusNatif: string, contexte: string, contexteAutre: string;
const ids: Record<string, string> = {};
const racine = `/api/grc/${DEFAULT_SMSI}`;
const pestel = (smsi = DEFAULT_SMSI) => `/api/grc/${smsi}/pilotage/pestel`;
const swot = (ref: string, smsi = DEFAULT_SMSI) =>
  `/api/grc/${smsi}/pilotage/swot/fiches?processus=${encodeURIComponent(ref)}`;
const vue = async (a: Agent, smsi = DEFAULT_SMSI) => {
  const r = await a.get(pestel(smsi));
  expect(r.statusCode, r.body).toBe(200);
  return r.json() as VuePestel;
};
const tous = (v: VuePestel): EnjeuPestel[] => [
  ...v.nonClasses,
  ...v.parFacteur.flatMap((f) => f.enjeux),
  ...v.internes,
];
/** Enjeu par intitulé ; une ligne de fiche de contexte du périmètre commun figure aussi sur la carte de contexte
    (`issue:…`, sans processus) : `prefixe` choisit l'une ou l'autre. */
const enjeu = async (label: string, a: Agent = admin, smsi = DEFAULT_SMSI, prefixe = '') => {
  const e = tous(await vue(a, smsi)).find((x) => x.label === label && x.ref.startsWith(prefixe));
  expect(e, label).toBeDefined();
  return e!;
};
const lireSwot = async (a: Agent, ref: string, smsi = DEFAULT_SMSI) => {
  const r = await a.get(swot(ref, smsi));
  expect(r.statusCode, r.body).toBe(200);
  return SwotFiches.parse(r.json());
};
const enjeuxDuSwot = async (ref: string, smsi = DEFAULT_SMSI, a: Agent = admin) =>
  (await lireSwot(a, ref, smsi)).elements
    .filter((e) => e.source === 'enjeu')
    .map((e) => `${e.quadrant} ${e.intitule} · ${e.detail}`);
const journal = async (action: string) =>
  (
    await t.svc.db.q<{ username: string; target: string; details: Record<string, unknown> }>(
      'SELECT username, target, details FROM audit_log WHERE action=$1 ORDER BY id',
      [action],
    )
  ).rows;

beforeAll(async () => {
  t = await createTestApp();
  admin = await login(t, await makeUser(t, 'enj_admin', 'admin'));
  contributeur = await login(t, await makeUser(t, 'enj_contrib', 'rw'));
  lecteur = await login(t, await makeUser(t, 'enj_lecteur', 'ro'));
  // Droit de modifier, mais accès en lecture seule au périmètre commun.
  const ls = await makeUser(t, 'enj_lecture_seule', 'rw');
  await t.svc.db.q('UPDATE grc_members SET can_write=false WHERE user_id=$1', [ls.id]);
  lectureSeule = await login(t, ls);
  horsPerimetre = await login(t, await makeUser(t, 'enj_hors', 'rw', { rattache: false }));

  await seedState(t, {
    processes: [
      { id: 'PR1', name: 'Accueil fictif', owner: '', family: 'Réalisation' },
      { id: 'PR2', name: 'Achats fictifs', owner: '', family: 'Support' },
      { id: 'PR3', name: 'Processus fictif sans enjeu', owner: '', family: 'Support' },
    ],
    objectives: [
      {
        id: 'OBJ1',
        name: 'Objectif fictif',
        processes: ['PR1'],
        enjeux: [
          'Marché fictif en croissance : description fictive',
          'Menace cyber fictive',
          'Législation fictive sans sens',
          'Compétences internes fictives',
        ],
      },
      // Processus sans analyse SWOT : son SWOT se construit aussi depuis ses enjeux.
      { id: 'OBJ2', name: 'Objectif fictif des achats', processes: ['PR2'], enjeux: ['Concurrence fictive'] },
    ],
    swots: [
      {
        id: 'SW1',
        name: 'SWOT fictif',
        process: 'PR1',
        date: '2026-09-01',
        S: [],
        W: [],
        O: [],
        T: ['Menace fictive saisie dans le SWOT'],
      },
    ],
  });

  // Fiche de contexte reliée au processus PR1 par un lien transverse ; une autre, sans rattachement.
  const creer = async (smsi: string, kind: string, name: string, data: Record<string, unknown>) => {
    const r = await admin.post(`/api/grc/${smsi}/objects`, { kind, name, data });
    expect(r.statusCode, r.body).toBe(200);
    return r.json().id as string;
  };
  contexte = await creer(DEFAULT_SMSI, 'context', 'Contexte fictif', {
    issues: 'Externes : obligation réglementaire fictive\nInternes : culture fictive\nTension fictive sur le marché',
  });
  const lien = await admin.post(`${racine}/links`, {
    source: `object:${contexte}`,
    target: 'legacy:processes:PR1',
    type: 'related_to',
    note: '',
  });
  expect(lien.statusCode, lien.body).toBe(200);
  await creer(DEFAULT_SMSI, 'context', 'Contexte fictif non rattaché', { issues: 'Externes : enjeu fictif isolé' });

  // Autre périmètre : processus du Pilotage et fiche de contexte reliée.
  autre = (
    await admin.post('/api/grc/smsis', { name: 'Périmètre fictif des enjeux', scope: 'x', timezone: 'Europe/Paris' })
  ).json().id as string;
  processusNatif = await creer(autre, 'process', 'Processus fictif natif', {});
  contexteAutre = await creer(autre, 'context', 'Contexte fictif du périmètre', {
    issues: 'Externes : partenaire fictif fiable',
  });
  const lienAutre = await admin.post(`/api/grc/${autre}/links`, {
    source: `object:${contexteAutre}`,
    target: `object:${processusNatif}`,
    type: 'related_to',
    note: '',
  });
  expect(lienAutre.statusCode, lienAutre.body).toBe(200);

  // Fiches rattachables : risques, piste de progrès, écart (non rattachable), risque archivé, risque d'un autre périmètre,
  // piste d'un registre restreint.
  const risque = async (nom: string, smsi = DEFAULT_SMSI, archive = false) => {
    const r = await t.svc.db.one<{ id: string }>(
      `INSERT INTO grc_objects(smsi_id, kind, module, name, data, archived, created_by, updated_by)
       VALUES ($1, 'risk', 'pilotage', $2, '{}', $3, 'test', 'test') RETURNING id`,
      [smsi, nom, archive],
    );
    ids[nom] = r!.id;
  };
  await risque('Risque fictif de fuite');
  await risque('Risque fictif d’indisponibilité');
  await risque('Risque fictif archivé', DEFAULT_SMSI, true);
  await risque('Risque fictif d’un autre périmètre', autre);
  const constat = async (nom: string, data: Record<string, unknown>) => {
    ids[nom] = await creer(DEFAULT_SMSI, 'nonconformity', nom, { findingType: 'nonconformity', refs: [], ...data });
  };
  await constat('Piste fictive de progrès', { findingType: 'opportunity' });
  await constat('Écart fictif majeur', { classification: 'majeure' });
  await constat('Piste fictive restreinte', { findingType: 'opportunity' });
  const registre = (await t.svc.db.one<{ id: string }>(
    `INSERT INTO registres(kind, name, reference_smsi_id, restricted, created_by, updated_by)
     VALUES ('ecarts', 'Registre fictif restreint', $1, true, 'test', 'test') RETURNING id`,
    [DEFAULT_SMSI],
  ))!.id;
  await t.svc.db.q('INSERT INTO registre_perimetres(registre_id, smsi_id) VALUES ($1,$2)', [registre, DEFAULT_SMSI]);
  await t.svc.db.q('UPDATE grc_objects SET registre_id=$2 WHERE id=$1', [ids['Piste fictive restreinte'], registre]);
});
afterAll(() => t.close());

describe('sens d’un enjeu (registre des enjeux)', () => {
  it('se règle sur un enjeu de la carte de contexte et sur une ligne de fiche de contexte, puis se retire', async () => {
    const marche = await enjeu('Marché fictif en croissance');
    const ligne = await enjeu('obligation réglementaire fictive', admin, DEFAULT_SMSI, 'context:');
    expect(marche.sens).toBeNull();
    expect(ligne.ref).toBe(`context:${contexte}:0`);
    const avant = (await t.svc.db.one<{ n: number }>('SELECT count(*)::int n FROM grc_objects'))!.n;
    const r = await contributeur.put(`${pestel()}/sens`, {
      sens: { [marche.ref]: 'favorable', [ligne.ref]: 'defavorable' },
    });
    expect(r.statusCode, r.body).toBe(200);
    expect(r.json()).toEqual({ orientes: 2 });
    expect((await enjeu('Marché fictif en croissance')).sens).toBe('favorable');
    expect((await enjeu('obligation réglementaire fictive', lecteur, DEFAULT_SMSI, 'context:')).sens).toBe(
      'defavorable',
    );
    // Aucun objet créé ; réglage rangé par périmètre.
    expect((await t.svc.db.one<{ n: number }>('SELECT count(*)::int n FROM grc_objects'))!.n).toBe(avant);
    const reglage = await t.svc.db.one<{ value: { sens: Record<string, string> } }>(
      'SELECT value FROM settings WHERE key=$1',
      [`swot-enjeux:${DEFAULT_SMSI}`],
    );
    expect(reglage!.value.sens).toEqual({ [marche.ref]: 'favorable', [ligne.ref]: 'defavorable' });
    // Journal d'audit : auteur, clé et sens posés.
    const j = await journal('pilotage.enjeux.sens.updated');
    expect(j.at(-1)).toMatchObject({
      username: 'enj_contrib',
      target: `swot-enjeux:${DEFAULT_SMSI}`,
      details: { smsiId: DEFAULT_SMSI, sens: { [marche.ref]: 'favorable', [ligne.ref]: 'defavorable' } },
    });
    // Retrait : non renseigné.
    expect((await contributeur.put(`${pestel()}/sens`, { sens: { [ligne.ref]: '' } })).statusCode).toBe(200);
    expect((await enjeu('obligation réglementaire fictive', admin, DEFAULT_SMSI, 'context:')).sens).toBeNull();
    expect((await contributeur.put(`${pestel()}/sens`, { sens: { [ligne.ref]: 'defavorable' } })).statusCode).toBe(200);
  });

  it('refuse un enjeu interne, inexistant, une ligne saisie d’un SWOT et un sens inconnu', async () => {
    const interne = await enjeu('Compétences internes fictives');
    expect(interne.nature).toBe('int');
    const put = (sens: Record<string, string>) => admin.put(`${pestel()}/sens`, { sens });
    expect((await put({ [interne.ref]: 'favorable' })).statusCode).toBe(422);
    expect((await put({ [`context:${contexte}:1`]: 'favorable' })).statusCode).toBe(422);
    expect((await put({ 'issue:zzzz': 'favorable' })).statusCode).toBe(422);
    expect((await put({ [(await enjeu('Marché fictif en croissance')).ref]: 'neutre' })).statusCode).toBe(422);
    const saisi = tous(await vue(admin)).find((e) => e.source === 'saisi');
    if (saisi) expect((await put({ [saisi.ref]: 'favorable' })).statusCode).toBe(422);
    expect((await admin.put(`${pestel()}/sens`, { sens: {}, autre: 1 })).statusCode).toBe(422);
  });

  it('droits : modifier le pilotage et accès en écriture au périmètre', async () => {
    const ref = (await enjeu('Menace cyber fictive')).ref;
    const corps = { sens: { [ref]: 'defavorable' } };
    expect((await new Agent(t).put(`${pestel()}/sens`, corps)).statusCode).toBe(401);
    expect((await lecteur.put(`${pestel()}/sens`, corps)).statusCode).toBe(403);
    expect((await lectureSeule.put(`${pestel()}/sens`, corps)).statusCode).toBe(403);
    expect((await horsPerimetre.put(`${pestel()}/sens`, corps)).statusCode).toBe(404);
    // Rien n'a été posé par ces refus.
    expect((await enjeu('Menace cyber fictive')).sens).toBeNull();
    expect((await journal('pilotage.enjeux.sens.updated')).some((l) => l.username !== 'enj_contrib')).toBe(false);
  });
});

describe('SWOT des processus : enjeux externes orientés', () => {
  it('favorable → opportunité, défavorable → menace ; sans sens ou interne : absent', async () => {
    const menace = (await enjeu('Menace cyber fictive')).ref;
    expect((await admin.put(`${pestel()}/sens`, { sens: { [menace]: 'defavorable' } })).statusCode).toBe(200);
    expect(await enjeuxDuSwot('legacy:processes:PR1')).toEqual([
      'O Marché fictif en croissance · Enjeu externe favorable',
      'T Menace cyber fictive · Enjeu externe défavorable',
      'T obligation réglementaire fictive · Enjeu externe défavorable',
    ]);
    const r = await lireSwot(admin, 'legacy:processes:PR1');
    const marche = r.elements.find((e) => e.intitule === 'Marché fictif en croissance')!;
    expect(marche.lien).toBe(
      `/pilotage/pestel?${new URLSearchParams({ perimetre: DEFAULT_SMSI, enjeu: marche.ref }).toString()}`,
    );
    // Enjeux après les fiches du quadrant, avant les lignes saisies.
    const menaces = r.elements.filter((e) => e.quadrant === 'T').map((e) => e.source);
    expect(menaces).toEqual(['enjeu', 'enjeu', 'saisi']);
  });

  it('un enjeu tiré de l’analyse SWOT du processus n’est pas repris deux fois', async () => {
    const saisie = await enjeu('Menace fictive saisie dans le SWOT');
    expect(saisie.source).toBe('enjeu');
    expect((await admin.put(`${pestel()}/sens`, { sens: { [saisie.ref]: 'defavorable' } })).statusCode).toBe(200);
    const r = await lireSwot(admin, 'legacy:processes:PR1');
    expect(r.elements.filter((e) => e.intitule === 'Menace fictive saisie dans le SWOT').map((e) => e.source)).toEqual([
      'saisi',
    ]);
  });

  it('tous les processus : sans analyse SWOT, d’un autre périmètre ; un processus sans enjeu n’en reçoit aucun', async () => {
    const concurrence = (await enjeu('Concurrence fictive')).ref;
    expect((await admin.put(`${pestel()}/sens`, { sens: { [concurrence]: 'defavorable' } })).statusCode).toBe(200);
    expect(await enjeuxDuSwot('legacy:processes:PR2')).toEqual(['T Concurrence fictive · Enjeu externe défavorable']);
    expect(await enjeuxDuSwot('legacy:processes:PR3')).toEqual([]);
    const partenaire = await enjeu('partenaire fictif fiable', admin, autre);
    expect(partenaire.ref).toBe(`context:${contexteAutre}:0`);
    expect((await admin.put(`${pestel(autre)}/sens`, { sens: { [partenaire.ref]: 'favorable' } })).statusCode).toBe(
      200,
    );
    expect(await enjeuxDuSwot(`object:${processusNatif}`, autre)).toEqual([
      'O partenaire fictif fiable · Enjeu externe favorable',
    ]);
    // Le sens est propre au périmètre : le périmètre commun n'en reçoit pas.
    expect(
      JSON.stringify((await t.svc.db.one('SELECT value FROM settings WHERE key=$1', [`swot-enjeux:${DEFAULT_SMSI}`]))!),
    ).not.toContain(partenaire.ref);
    // Fiche de contexte non rattachée : ses enjeux n'entrent dans aucun SWOT, même orientés.
    const isole = (await enjeu('enjeu fictif isolé', admin, DEFAULT_SMSI, 'context:')).ref;
    expect((await admin.put(`${pestel()}/sens`, { sens: { [isole]: 'favorable' } })).statusCode).toBe(200);
    for (const p of ['PR1', 'PR2', 'PR3'])
      expect((await enjeuxDuSwot(`legacy:processes:${p}`)).join(' ')).not.toContain('enjeu fictif isolé');
  });

  it('lecteur sans droit de lire le pilotage : aucun enjeu ne sort', async () => {
    const incidents = await login(t, await makeUser(t, 'enj_incidents', 'ro', { modules: ['incidents'] }));
    expect((await incidents.get(swot('legacy:processes:PR1'))).statusCode).toBe(403);
    expect((await incidents.get(pestel())).statusCode).toBe(403);
  });
});

describe('risques et pistes de progrès rattachés à un enjeu (4.1 → 6.1)', () => {
  it('rattache un risque et une piste, les rend sous l’enjeu avec le lien de leur fiche, puis en retire un', async () => {
    const e = await enjeu('Menace cyber fictive');
    const corps = {
      enjeu: e.ref,
      ajouter: [`object:${ids['Risque fictif de fuite']}`, `object:${ids['Piste fictive de progrès']}`],
      retirer: [],
    };
    const r = await contributeur.put(`${pestel()}/fiches`, corps);
    expect(r.statusCode, r.body).toBe(200);
    expect(r.json()).toEqual({ fiches: 2 });
    // Risques d'abord, puis pistes de progrès.
    expect((await enjeu('Menace cyber fictive', lecteur)).fiches).toEqual([
      {
        ref: `object:${ids['Risque fictif de fuite']}`,
        intitule: 'Risque fictif de fuite',
        source: 'risque',
        lien: `/pilotage/risques?perimetre=${DEFAULT_SMSI}&ouvrir=${ids['Risque fictif de fuite']}`,
      },
      {
        ref: `object:${ids['Piste fictive de progrès']}`,
        intitule: 'Piste fictive de progrès',
        source: 'piste',
        lien: `/pilotage/amelioration?perimetre=${DEFAULT_SMSI}&ouvrir=${ids['Piste fictive de progrès']}`,
      },
    ]);
    // Un autre enjeu n'en reçoit aucune.
    expect((await enjeu('Marché fictif en croissance')).fiches).toBeUndefined();
    const j = await journal('pilotage.enjeux.fiches.updated');
    expect(j.at(-1)).toMatchObject({
      username: 'enj_contrib',
      target: `enjeux-fiches:${DEFAULT_SMSI}`,
      details: { smsiId: DEFAULT_SMSI, enjeu: e.ref, ajoutees: corps.ajouter, retirees: [] },
    });
    // Retrait (ajouts et retraits : jamais une liste complète).
    const retrait = await contributeur.put(`${pestel()}/fiches`, {
      enjeu: e.ref,
      ajouter: [],
      retirer: [`object:${ids['Piste fictive de progrès']}`],
    });
    expect(retrait.json()).toEqual({ fiches: 1 });
    expect((await enjeu('Menace cyber fictive')).fiches?.map((f) => f.intitule)).toEqual(['Risque fictif de fuite']);
  });

  it('une ligne de fiche de contexte reçoit aussi des risques', async () => {
    const ligne = await enjeu('obligation réglementaire fictive', admin, DEFAULT_SMSI, 'context:');
    const r = await admin.put(`${pestel()}/fiches`, {
      enjeu: ligne.ref,
      ajouter: [`object:${ids['Risque fictif d’indisponibilité']}`],
      retirer: [],
    });
    expect(r.statusCode, r.body).toBe(200);
    expect(
      (await enjeu('obligation réglementaire fictive', admin, DEFAULT_SMSI, 'context:')).fiches?.map((f) => f.source),
    ).toEqual(['risque']);
  });

  it('refuse un écart, un risque archivé ou d’un autre périmètre, un enjeu interne ou inexistant', async () => {
    const e = (await enjeu('Menace cyber fictive')).ref;
    const ajouter = (ref: string, enjeuRef = e) =>
      admin.put(`${pestel()}/fiches`, { enjeu: enjeuRef, ajouter: [ref], retirer: [] });
    for (const nom of ['Écart fictif majeur', 'Risque fictif archivé', 'Risque fictif d’un autre périmètre'])
      expect((await ajouter(`object:${ids[nom]}`)).statusCode, nom).toBe(422);
    const risque = `object:${ids['Risque fictif de fuite']}`;
    expect((await ajouter(risque, (await enjeu('Compétences internes fictives')).ref)).statusCode).toBe(422);
    expect((await ajouter(risque, 'issue:zzzz')).statusCode).toBe(422);
    expect((await ajouter('risk:x')).statusCode).toBe(422);
    expect((await enjeu('Menace cyber fictive')).fiches?.map((f) => f.intitule)).toEqual(['Risque fictif de fuite']);
  });

  it('droits : modifier le pilotage et accès en écriture au périmètre', async () => {
    const corps = {
      enjeu: (await enjeu('Marché fictif en croissance')).ref,
      ajouter: [`object:${ids['Risque fictif de fuite']}`],
      retirer: [],
    };
    expect((await new Agent(t).put(`${pestel()}/fiches`, corps)).statusCode).toBe(401);
    expect((await lecteur.put(`${pestel()}/fiches`, corps)).statusCode).toBe(403);
    expect((await lectureSeule.put(`${pestel()}/fiches`, corps)).statusCode).toBe(403);
    expect((await horsPerimetre.put(`${pestel()}/fiches`, corps)).statusCode).toBe(404);
    expect((await enjeu('Marché fictif en croissance')).fiches).toBeUndefined();
  });

  it('registre restreint : la fiche est masquée au lecteur, qui ne peut ni la rattacher ni la retirer', async () => {
    const e = (await enjeu('Menace cyber fictive')).ref;
    const restreinte = `object:${ids['Piste fictive restreinte']}`;
    // L'administrateur la rattache.
    expect((await admin.put(`${pestel()}/fiches`, { enjeu: e, ajouter: [restreinte], retirer: [] })).statusCode).toBe(
      200,
    );
    expect((await enjeu('Menace cyber fictive', admin)).fiches?.map((f) => f.intitule)).toContain(
      'Piste fictive restreinte',
    );
    // Le lecteur et le contributeur sans attribution ne la voient pas.
    for (const a of [lecteur, contributeur]) {
      const fiches = (await enjeu('Menace cyber fictive', a)).fiches ?? [];
      expect(fiches.map((f) => f.intitule)).toEqual(['Risque fictif de fuite']);
      expect(JSON.stringify(await vue(a))).not.toContain('Piste fictive restreinte');
    }
    // Le contributeur ne peut pas la rattacher ailleurs, et son retrait est sans effet.
    const autreEnjeu = (await enjeu('Marché fictif en croissance')).ref;
    expect(
      (await contributeur.put(`${pestel()}/fiches`, { enjeu: autreEnjeu, ajouter: [restreinte], retirer: [] }))
        .statusCode,
    ).toBe(422);
    const retrait = await contributeur.put(`${pestel()}/fiches`, { enjeu: e, ajouter: [], retirer: [restreinte] });
    expect(retrait.statusCode, retrait.body).toBe(200);
    expect((await enjeu('Menace cyber fictive', admin)).fiches?.map((f) => f.intitule)).toContain(
      'Piste fictive restreinte',
    );
  });

  it('une fiche archivée après son rattachement n’est plus rendue', async () => {
    const e = (await enjeu('obligation réglementaire fictive', admin, DEFAULT_SMSI, 'context:')).ref;
    await t.svc.db.q('UPDATE grc_objects SET archived=true WHERE id=$1', [ids['Risque fictif d’indisponibilité']]);
    expect((await enjeu('obligation réglementaire fictive', admin, DEFAULT_SMSI, 'context:')).fiches).toBeUndefined();
    expect(e).toBe(`context:${contexte}:0`);
  });
});
