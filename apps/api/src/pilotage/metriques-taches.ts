/* Métriques des tâches récurrentes (ADR 0123) : une série désigne des indicateurs de son périmètre ; déclarer une de ses
   occurrences « Réalisée » demande leur valeur, inscrite comme mesure de l'indicateur (suivi_indicateurs_valeurs), donc lue par
   les objectifs, la synthèse et les tableaux de bord sans copie.
   Droits : associer un indicateur demande de pouvoir le modifier (module Pilotage et périmètre en écriture). La personne qui
   valide l'occurrence n'a besoin que de son droit de contribuer : elle n'écrit que dans les indicateurs associés. */
import {
  formatValeurIndicateur,
  GRC_MODULES,
  jourParis,
  lireMetrique,
  valeurIndicateur,
  type MesureValidation,
  type MetriqueAttendue,
  type ValidationOccurrenceBody,
} from '@suivi/shared';
import { isObject, type JsonObject } from '@suivi/shared/legacy';
import type { SessionUser } from '../auth.js';
import type { Client } from '../db/db.js';
import type { Grc } from '../grc/core.js';
import { perimetreDe } from '../historique/registre.js';
import { HttpError } from '../http/errors.js';
import { verrouillerEtat } from '../legacy/store.js';

const lignes = (etat: JsonObject): JsonObject[] =>
  (Array.isArray(etat.indicators) ? (etat.indicators as unknown[]) : []).filter(isObject);
const calcule = (i: JsonObject) => !!i.calc && i.auto !== false;
const nomDe = (i: JsonObject) => (typeof i.name === 'string' && i.name.trim()) || String(i.id);
export const indicateursDe = (serie: { data: Record<string, unknown> } | null): string[] =>
  Array.isArray(serie?.data.indicateurs)
    ? serie.data.indicateurs.filter((i): i is string => typeof i === 'string')
    : [];

export class MetriquesTaches {
  constructor(private readonly g: Grc) {}

  /** Association : seuls les indicateurs ajoutés sont contrôlés, pour qu'une fiche déjà associée reste modifiable par un
      gestionnaire de la série qui n'a pas de droit sur le Pilotage. */
  async verifierAssociation(
    smsi: string,
    apres: readonly string[],
    avant: readonly string[],
    user: SessionUser,
    c: Client,
  ) {
    const ajoutes = apres.filter((id) => !avant.includes(id));
    if (!ajoutes.length) return;
    await this.g.permission(user, GRC_MODULES.indicator, 'modifier');
    await this.g.access(smsi, user, true, c);
    const etat = await this.g.legacy.recompose(c);
    const connus = new Map(
      lignes(etat?.data ?? {})
        .filter((i) => perimetreDe(i) === smsi)
        .map((i) => [i.id, i]),
    );
    for (const id of ajoutes) {
      const i = connus.get(id);
      if (!i) throw new HttpError(422, 'Métrique inconnue dans ce périmètre.');
      if (calcule(i))
        throw new HttpError(422, `« ${nomDe(i)} » est calculée automatiquement : sa valeur ne se saisit pas.`);
    }
  }

  /** Indicateurs de la série encore saisissables, dans l'ordre choisi ; aucun si le module Pilotage est désactivé. */
  private async attendus(etat: JsonObject, smsi: string, ids: readonly string[]): Promise<JsonObject[]> {
    if ((await this.g.modules.state()).disabled.includes(GRC_MODULES.indicator)) return [];
    const parId = new Map(
      lignes(etat)
        .filter((i) => perimetreDe(i) === smsi && !calcule(i))
        .map((i) => [i.id, i]),
    );
    return ids.map((id) => parId.get(id)).filter((i) => i !== undefined);
  }

  /** Métriques à présenter dans le formulaire de validation. */
  async aRenseigner(smsi: string, ids: readonly string[]): Promise<MetriqueAttendue[]> {
    if (!ids.length) return [];
    const etat = await this.g.legacy.recompose();
    if (!etat) return [];
    return (await this.attendus(etat.data, smsi, ids)).map((i) => {
      const d = valeurIndicateur(i, etat.data);
      const cible = i.dir && i.target !== '' && i.target != null;
      return {
        id: String(i.id),
        nom: nomDe(i),
        cible: cible ? `${String(i.dir)} ${formatValeurIndicateur(i, i.target)}` : '',
        nombre: i.dir === '≤' || i.dir === '≥',
        derniere: d.v == null || d.v === '' ? null : { valeur: formatValeurIndicateur(i, d.v), date: d.date },
      };
    });
  }

  /** Inscrit les mesures d'une occurrence réalisée, dans la transaction de sa validation. Toutes les métriques de la série
      sont exigées. Une occurrence rouverte puis validée de nouveau corrige sa mesure (même date) au lieu d'en ajouter une :
      la valeur d'origine reste au journal de validation. */
  async enregistrer(
    c: Client,
    smsi: string,
    occurrence: { id: string; name: string },
    ids: readonly string[],
    saisies: ValidationOccurrenceBody['mesures'],
    user: SessionUser,
    ip: string,
  ): Promise<MesureValidation[]> {
    if (!ids.length) {
      if (saisies.length) throw new HttpError(422, 'Cette tâche récurrente n’a pas de métrique associée.');
      return [];
    }
    await verrouillerEtat(c);
    const etat = await this.g.legacy.recompose(c);
    if (!etat) throw new HttpError(409, 'Registre historique indisponible.');
    const attendus = await this.attendus(etat.data, smsi, ids);
    const parId = new Map(saisies.map((m) => [m.id, m.value]));
    if (saisies.some((m) => !attendus.some((i) => i.id === m.id)))
      throw new HttpError(422, 'Les métriques de cette tâche ont changé : rechargez la fiche avant de valider.');
    const manquantes = attendus.filter((i) => !parId.has(String(i.id)));
    if (manquantes.length)
      throw new HttpError(422, `Renseignez les métriques de la tâche : ${manquantes.map(nomDe).join(', ')}.`);
    if (!attendus.length) return [];
    const maintenant = new Date().toISOString();
    const mesures: MesureValidation[] = [];
    const suivants = new Map<JsonObject, JsonObject>();
    for (const i of attendus) {
      const lu = lireMetrique(i, parId.get(String(i.id))!);
      if ('erreur' in lu) throw new HttpError(422, `${nomDe(i)} : ${lu.erreur}`);
      const valeurs = Array.isArray(i.values) ? i.values : [];
      const rang = valeurs.findIndex((v) => isObject(v) && v.occurrence === occurrence.id);
      const precedente = rang >= 0 ? (valeurs[rang] as JsonObject) : null;
      const mesure: JsonObject = {
        date: typeof precedente?.date === 'string' ? precedente.date : jourParis(),
        v: lu.valeur,
        note: `Tâche récurrente : ${occurrence.name}`.slice(0, 500),
        createdAt: maintenant,
        occurrence: occurrence.id,
      };
      const suivant: JsonObject = {
        ...i,
        values: precedente ? valeurs.map((v, k) => (k === rang ? mesure : v)) : [...valeurs, mesure],
        updatedAt: maintenant,
        updatedBy: user.username,
      };
      if (isObject(i.pilotage)) {
        const { values: _copie, ...reste } = i.pilotage as JsonObject;
        suivant.pilotage = reste;
      }
      suivants.set(i, suivant);
      mesures.push({ id: String(i.id), nom: nomDe(i), valeur: formatValeurIndicateur(i, lu.valeur) });
    }
    etat.data.indicators = (etat.data.indicators as unknown[]).map((i) =>
      isObject(i) ? (suivants.get(i) ?? i) : i,
    ) as never;
    const r = await this.g.legacy.nativeWrite(c, etat.data, user, etat.version);
    if (r.conflict) throw new HttpError(412, 'Le registre a changé. Rechargez avant de valider.');
    for (const m of mesures) {
      const ref = `legacy:indicators:${m.id}`;
      await this.g.db.audit(
        user,
        ip,
        'pilotage.indicators.value-added',
        ref,
        { version: r.version, occurrence: occurrence.id },
        c,
      );
      await this.g.notify(c, ref, r.version, smsi, GRC_MODULES.indicator, user.username);
    }
    return mesures;
  }

  /** Indicateurs supprimés : retirés des séries. Leur identifiant pouvant resservir, une association oubliée viserait plus
      tard un autre indicateur. */
  async oublier(c: Client, smsi: string, ids: readonly string[], user: SessionUser, ip: string) {
    if (!ids.length) return;
    const series = await c.query<{ id: string }>(
      `SELECT id FROM grc_objects WHERE smsi_id=$1 AND kind='task_series' AND data->'indicateurs' ?| $2::text[] ORDER BY id FOR UPDATE`,
      [smsi, [...ids]],
    );
    for (const { id } of series.rows) {
      const o = await this.g.raw(id, c);
      if (!o) continue;
      const restants = indicateursDe(o).filter((i) => !ids.includes(i));
      await this.g.write(c, o, o.name, { ...o.data, indicateurs: restants }, user, ip, 'Métrique supprimée');
    }
  }
}
