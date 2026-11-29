/* Réglages des enjeux du contexte par périmètre (décisions du RSSI du 29/11/2026, ADR 0116), rangés comme le classement
   PESTEL des fiches du Pilotage (table `settings`, une clé par périmètre), sans migration :
   - `swot-enjeux:<périmètre>` : sens de chaque enjeu (`favorable`, `defavorable`) — ISO 9001:2015, 4.1, note 1 ;
   - `enjeux-fiches:<périmètre>` : risques et pistes de progrès rattachés à chaque enjeu (`object:<uuid>`) — traçabilité
     ISO/IEC 27001:2022 4.1 → 6.1.1.
   Les références des enjeux sont celles du PESTEL (`issue:…`, `context:<id>:<n>`, `swot:<id>:<O|T>:<n>`). Lecture simple ;
   écriture dans la transaction de l'appelant, ligne verrouillée (`FOR UPDATE`) pour ne perdre aucune modification
   concurrente. Ni droit ni contrôle ici : l'appelant (PilotagePestel) vérifie le périmètre, le droit et les références. */
import { SENS_ENJEU, type SensEnjeu } from '@suivi/shared';
import { isObject } from '@suivi/shared/legacy';
import { sql } from 'kysely';
import { surConnexion, type Client, type Kdb } from '../db/db.js';

export const cleSens = (smsi: string) => `swot-enjeux:${smsi}`;
export const cleFiches = (smsi: string) => `enjeux-fiches:${smsi}`;

type Lecteur = Kdb;

async function valeur(k: Lecteur, cle: string, verrou: boolean): Promise<Record<string, unknown>> {
  let q = k.selectFrom('settings').select('value').where('key', '=', cle);
  if (verrou) q = q.forUpdate();
  const r = await q.executeTakeFirst();
  return isObject(r?.value) ? (r.value as Record<string, unknown>) : {};
}

/** Sens rangés pour le périmètre ; une valeur inconnue est ignorée. */
export async function lireSens(k: Lecteur, smsi: string, verrou = false): Promise<Record<string, SensEnjeu>> {
  const v = await valeur(k, cleSens(smsi), verrou);
  const sens = isObject(v.sens) ? v.sens : {};
  return Object.fromEntries(
    Object.entries(sens).filter((e): e is [string, SensEnjeu] => SENS_ENJEU.includes(e[1] as SensEnjeu)),
  );
}

/** Fiches rattachées à chaque enjeu du périmètre (références `object:<uuid>`, sans doublon). */
export async function lireFiches(k: Lecteur, smsi: string, verrou = false): Promise<Record<string, string[]>> {
  const v = await valeur(k, cleFiches(smsi), verrou);
  const liens = isObject(v.liens) ? v.liens : {};
  return Object.fromEntries(
    Object.entries(liens).flatMap(([ref, l]) => {
      const refs = Array.isArray(l) ? [...new Set(l.filter((x): x is string => typeof x === 'string'))] : [];
      return refs.length ? [[ref, refs]] : [];
    }),
  );
}

/** Écrit la clé dans la transaction de l'appelant (après lecture verrouillée de la même clé). */
async function ecrire(c: Client, cle: string, value: Record<string, unknown>) {
  const json = JSON.stringify(value);
  await surConnexion(c)
    .insertInto('settings')
    .values({ key: cle, value: json })
    .onConflict((oc) => oc.column('key').doUpdateSet({ value: json, updated_at: sql<Date>`now()` }))
    .execute();
}

/** Verrouille la clé (créée vide si besoin) : deux écritures concurrentes s'enchaînent sans perte. */
export async function verrouillerReglage(c: Client, cle: string) {
  await surConnexion(c)
    .insertInto('settings')
    .values({ key: cle, value: JSON.stringify({}) })
    .onConflict((oc) => oc.doNothing())
    .execute();
  await surConnexion(c).selectFrom('settings').select('key').where('key', '=', cle).forUpdate().execute();
}

/** Applique des sens (vide : retirer) sous verrou ; `effacer` : références absorbées par une ligne du registre (périmètre
    commun), dont le sens propre est retiré. Rend les sens rangés après écriture et les sens effacés (pour le journal). */
export async function poserSens(
  c: Client,
  smsi: string,
  sens: Record<string, SensEnjeu | ''>,
  effacer: readonly string[] = [],
) {
  await verrouillerReglage(c, cleSens(smsi));
  const actuel = await lireSens(surConnexion(c), smsi, true);
  const effaces: Record<string, SensEnjeu> = {};
  for (const ref of effacer)
    if (actuel[ref] && !(ref in sens)) {
      effaces[ref] = actuel[ref];
      delete actuel[ref];
    }
  for (const [ref, s] of Object.entries(sens)) {
    if (s) actuel[ref] = s;
    else delete actuel[ref];
  }
  await ecrire(c, cleSens(smsi), { sens: actuel });
  return { sens: actuel, effaces };
}

/** Ajoute et retire des fiches rattachées à un enjeu sous verrou ; les fiches des références absorbées (`alias`) rejoignent
    l'enjeu et leurs entrées sont retirées. Rend les fiches de l'enjeu après écriture et les fiches reprises (journal). */
export async function poserFiches(
  c: Client,
  smsi: string,
  enjeu: string,
  ajouter: readonly string[],
  retirer: readonly string[],
  alias: readonly string[] = [],
) {
  await verrouillerReglage(c, cleFiches(smsi));
  const tous = await lireFiches(surConnexion(c), smsi, true);
  const fusion: Record<string, string[]> = {};
  let base = tous[enjeu] ?? [];
  for (const a of alias)
    if (tous[a]) {
      fusion[a] = tous[a];
      base = [...base, ...tous[a]];
      delete tous[a];
    }
  const retires = new Set(retirer);
  const suite = [...new Set([...base.filter((r) => !retires.has(r)), ...ajouter])];
  if (suite.length) tous[enjeu] = suite;
  else delete tous[enjeu];
  await ecrire(c, cleFiches(smsi), { liens: tous });
  return { suite, fusion };
}
