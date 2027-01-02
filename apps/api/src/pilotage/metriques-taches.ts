/* Métriques des tâches récurrentes (ADR 0123). Une métrique est un chiffre brut du périmètre (nom, unité) ; une tâche
   récurrente désigne celles à relever ; déclarer une de ses occurrences « Réalisée » demande leur valeur. L'indicateur porte la
   formule et la cible : ses mesures sont recalculées ici, dans l'état de l'outil de suivi (suivi_indicateurs_valeurs), donc
   lues par les objectifs, la synthèse, les exports et les tableaux de bord sans règle particulière.
   Droits : gérer ou associer une métrique demande le module Pilotage et le périmètre en écriture (le pilote). La personne qui
   valide l'occurrence n'a besoin que de son droit de contribuer : elle n'écrit que les métriques associées. */
import {
  cibleSuivie,
  dateReleve,
  etatIndicateur,
  formatNombreUnite,
  formatValeurIndicateur,
  GRC_MODULES,
  lireFormule,
  lireReleve,
  MetriqueBody,
  metriquesDe,
  serieFormule,
  valeurIndicateur,
  type CibleSuivie,
  type EvolutionMetrique,
  type FicheMesure,
  type MesureValidation,
  type Metrique,
  type MetriqueAttendue,
  type MetriqueDto,
  type Releve,
  type ValidationOccurrenceBody,
} from '@suivi/shared';
import { isObject, type JsonObject } from '@suivi/shared/legacy';
import type { SessionUser } from '../auth.js';
import type { Client } from '../db/db.js';
import type { Grc } from '../grc/core.js';
import { perimetreDe } from '../historique/registre.js';
import { HttpError } from '../http/errors.js';
import { verrouillerEtat } from '../legacy/store.js';

/** Relevés précédents présentés avec le champ de saisie. */
const PRECEDENTS = 6;
const lignes = (etat: JsonObject, smsi: string): JsonObject[] =>
  (Array.isArray(etat.indicators) ? (etat.indicators as unknown[]) : [])
    .filter(isObject)
    .filter((i) => perimetreDe(i) === smsi);
const nomDe = (i: JsonObject) => (typeof i.name === 'string' && i.name.trim()) || String(i.id);
const formuleDe = (i: JsonObject) => (typeof i.formule === 'string' ? i.formule : '');
/** Métriques d'un indicateur ; aucune s'il n'a pas de formule lisible. */
const utilisees = (i: JsonObject): string[] => {
  const lu = formuleDe(i) ? lireFormule(formuleDe(i)) : null;
  return lu && 'expression' in lu ? metriquesDe(lu.expression) : [];
};
/** Cible d'une métrique : celle du premier indicateur dont la formule est cette seule métrique et la cible, un nombre. */
const cibleDe = (indicateurs: readonly JsonObject[], id: string): CibleSuivie | null => {
  for (const i of indicateurs) {
    const lu = formuleDe(i) ? lireFormule(formuleDe(i)) : null;
    if (!lu || !('expression' in lu) || lu.expression.type !== 'metrique' || lu.expression.id !== id) continue;
    const cible = cibleSuivie(i);
    if (cible) return cible;
  }
  return null;
};
export const metriquesSerie = (serie: { data: Record<string, unknown> } | null): string[] =>
  Array.isArray(serie?.data.metriques) ? serie.data.metriques.filter((i): i is string => typeof i === 'string') : [];

export class MetriquesTaches {
  constructor(private readonly g: Grc) {}

  private async duPerimetre(smsi: string, c?: Client): Promise<Metrique[]> {
    const sql = 'SELECT id, nom, unite FROM metriques WHERE smsi_id=$1 ORDER BY lower(nom), id';
    return (await (c ? c.query<Metrique>(sql, [smsi]) : this.g.db.q<Metrique>(sql, [smsi]))).rows;
  }
  private async releves(ids: readonly string[], c: Client): Promise<Releve[]> {
    return (
      await c.query<Releve>(
        `SELECT metrique_id AS "metriqueId", to_char(date,'YYYY-MM-DD') AS date, valeur FROM metriques_releves
         WHERE metrique_id = ANY($1::uuid[]) ORDER BY date, created_at, occurrence_id`,
        [[...ids]],
      )
    ).rows;
  }

  /* -------------------------------------------------------------------------------- Métriques du périmètre */

  async lister(smsi: string, user: SessionUser): Promise<MetriqueDto[]> {
    await this.g.permission(user, GRC_MODULES.indicator, 'lire');
    await this.g.access(smsi, user);
    const metriques = await this.duPerimetre(smsi);
    if (!metriques.length) return [];
    const releves = await this.g.db.q<{ id: string; n: number; valeur: number; date: string }>(
      `SELECT DISTINCT ON (r.metrique_id) r.metrique_id AS id, r.valeur, to_char(r.date,'YYYY-MM-DD') AS date,
              (count(*) OVER (PARTITION BY r.metrique_id))::int AS n
       FROM metriques_releves r JOIN metriques m ON m.id=r.metrique_id WHERE m.smsi_id=$1
       ORDER BY r.metrique_id, r.date DESC, r.created_at DESC, r.occurrence_id DESC`,
      [smsi],
    );
    const parId = new Map(releves.rows.map((r) => [r.id, r]));
    const series = (
      await this.g.db.q<{ id: string; nom: string; metriques: string[] }>(
        `SELECT id, name AS nom, data->'metriques' AS metriques FROM grc_objects
         WHERE smsi_id=$1 AND kind='task_series' AND NOT archived AND jsonb_typeof(data->'metriques')='array'
         ORDER BY name, id`,
        [smsi],
      )
    ).rows;
    const etat = await this.g.legacy.recompose();
    const bruts = lignes(etat?.data ?? {}, smsi);
    const indicateurs = bruts.map((i) => ({
      id: String(i.id),
      nom: nomDe(i),
      metriques: utilisees(i),
    }));
    const quiCite = (l: { id: string; nom: string; metriques: string[] }[], id: string) =>
      l.filter((x) => x.metriques.includes(id)).map(({ id, nom }) => ({ id, nom }));
    return metriques.map((m) => {
      const r = parId.get(m.id);
      return {
        ...m,
        releves: r?.n ?? 0,
        dernier: r ? { valeur: r.valeur, date: r.date } : null,
        taches: quiCite(series, m.id),
        indicateurs: quiCite(indicateurs, m.id),
        cible: cibleDe(bruts, m.id),
      };
    });
  }

  /** Tous les relevés d'une métrique. À date égale (deux tâches la relèvent), le dernier inscrit l'emporte, comme dans
      une formule. */
  async evolution(smsi: string, id: string, user: SessionUser): Promise<EvolutionMetrique> {
    await this.g.permission(user, GRC_MODULES.indicator, 'lire');
    await this.g.access(smsi, user);
    if (!(await this.duPerimetre(smsi)).some((m) => m.id === id)) throw new HttpError(404, 'Métrique introuvable.');
    const { rows } = await this.g.db.q<{ date: string; valeur: number }>(
      `SELECT DISTINCT ON (metriques_releves.date) to_char(date,'YYYY-MM-DD') AS date, valeur FROM metriques_releves
       WHERE metrique_id=$1 ORDER BY metriques_releves.date, created_at DESC, occurrence_id DESC`,
      [id],
    );
    return { points: rows };
  }

  private async exigerPilote(smsi: string, user: SessionUser, c: Client, droit: 'modifier' | 'supprimer' = 'modifier') {
    await this.g.permission(user, GRC_MODULES.indicator, droit);
    await this.g.access(smsi, user, true, c);
  }
  private async exigerNomLibre(smsi: string, nom: string, c: Client, sauf?: string) {
    const pris = await c.query('SELECT 1 FROM metriques WHERE smsi_id=$1 AND lower(nom)=lower($2) AND id<>$3', [
      smsi,
      nom,
      sauf ?? '00000000-0000-0000-0000-000000000000',
    ]);
    if (pris.rowCount) throw new HttpError(409, `La métrique « ${nom} » existe déjà dans ce périmètre.`);
  }

  async creer(smsi: string, input: unknown, user: SessionUser, ip: string): Promise<Metrique> {
    const b = MetriqueBody.parse(input);
    return this.g.db.tx(async (c) => {
      await this.exigerPilote(smsi, user, c);
      await verrouillerEtat(c);
      await this.exigerNomLibre(smsi, b.nom, c);
      const r = await c.query<Metrique>(
        'INSERT INTO metriques(smsi_id, nom, unite, created_by) VALUES ($1,$2,$3,$4) RETURNING id, nom, unite',
        [smsi, b.nom, b.unite, user.username],
      );
      await this.g.db.audit(user, ip, 'metrique.creee', r.rows[0]!.id, { smsi, nom: b.nom, unite: b.unite }, c);
      return r.rows[0]!;
    }, user.username);
  }

  /** Renommer ne touche ni les tâches ni les formules, qui désignent la métrique par son identifiant. */
  async modifier(smsi: string, id: string, input: unknown, user: SessionUser, ip: string): Promise<Metrique> {
    const b = MetriqueBody.parse(input);
    return this.g.db.tx(async (c) => {
      await this.exigerPilote(smsi, user, c);
      await verrouillerEtat(c);
      await this.exigerNomLibre(smsi, b.nom, c, id);
      const r = await c.query<Metrique>(
        'UPDATE metriques SET nom=$3, unite=$4 WHERE id=$1 AND smsi_id=$2 RETURNING id, nom, unite',
        [id, smsi, b.nom, b.unite],
      );
      if (!r.rowCount) throw new HttpError(404, 'Métrique introuvable.');
      await this.g.db.audit(user, ip, 'metrique.modifiee', id, { smsi, nom: b.nom, unite: b.unite }, c);
      return r.rows[0]!;
    }, user.username);
  }

  /** Supprime la métrique et ses relevés, et la retire des tâches. Refusé tant qu'un indicateur l'utilise : il perdrait
      toutes ses valeurs. Le journal des validations garde les siennes. */
  async supprimer(smsi: string, id: string, user: SessionUser, ip: string) {
    return this.g.db.tx(async (c) => {
      await this.exigerPilote(smsi, user, c, 'supprimer');
      await verrouillerEtat(c);
      const m = (await this.duPerimetre(smsi, c)).find((x) => x.id === id);
      if (!m) throw new HttpError(404, 'Métrique introuvable.');
      const etat = await this.g.legacy.recompose(c);
      const citee = lignes(etat?.data ?? {}, smsi).filter((i) => utilisees(i).includes(id));
      if (citee.length)
        throw new HttpError(
          409,
          `« ${m.nom} » sert à calculer : ${citee.map(nomDe).join(', ')}. Modifiez d’abord la formule de l’indicateur.`,
        );
      const series = await c.query<{ id: string }>(
        `SELECT id FROM grc_objects WHERE smsi_id=$1 AND kind='task_series' AND data->'metriques' ? $2 ORDER BY id FOR UPDATE`,
        [smsi, id],
      );
      for (const s of series.rows) {
        const o = await this.g.raw(s.id, c);
        if (!o) continue;
        const restantes = metriquesSerie(o).filter((x) => x !== id);
        await this.g.write(c, o, o.name, { ...o.data, metriques: restantes }, user, ip, 'Métrique supprimée');
      }
      const releves = await c.query('DELETE FROM metriques_releves WHERE metrique_id=$1', [id]);
      await c.query('DELETE FROM metriques WHERE id=$1', [id]);
      await this.g.db.audit(
        user,
        ip,
        'metrique.supprimee',
        id,
        { smsi, nom: m.nom, releves: releves.rowCount ?? 0 },
        c,
      );
      return { id, releves: releves.rowCount ?? 0, taches: series.rows.length };
    }, user.username);
  }

  /* -------------------------------------------------------------------------------- Tâche récurrente */

  /** Association : seules les métriques ajoutées sont contrôlées, pour qu'une fiche déjà associée reste modifiable par un
      gestionnaire de la série qui n'a pas de droit sur le Pilotage. */
  async verifierAssociation(
    smsi: string,
    apres: readonly string[],
    avant: readonly string[],
    user: SessionUser,
    c: Client,
  ) {
    const ajoutees = apres.filter((id) => !avant.includes(id));
    if (!ajoutees.length) return;
    await this.exigerPilote(smsi, user, c);
    const connues = new Set((await this.duPerimetre(smsi, c)).map((m) => m.id));
    if (ajoutees.some((id) => !connues.has(id))) throw new HttpError(422, 'Métrique inconnue dans ce périmètre.');
  }

  /** Métriques à relever, dans l'ordre choisi ; aucune si le module Pilotage est désactivé. */
  private async attendues(smsi: string, ids: readonly string[], c?: Client): Promise<Metrique[]> {
    if (!ids.length || (await this.g.modules.state()).disabled.includes(GRC_MODULES.indicator)) return [];
    const parId = new Map((await this.duPerimetre(smsi, c)).map((m) => [m.id, m]));
    return ids.map((id) => parId.get(id)).filter((m) => m !== undefined);
  }

  /** Indicateurs du périmètre calculés à partir de ces métriques, avec leur dernière valeur et leur cible (ADR 0129).
      L'appelant a vérifié l'accès au périmètre ; sans droit sur les indicateurs, la liste est vide. */
  async indicateursAlimentes(
    smsi: string,
    ids: readonly string[],
    user: SessionUser,
  ): Promise<FicheMesure['indicateurs']> {
    if (!ids.length || !(await this.g.visible(user, smsi, GRC_MODULES.indicator))) return [];
    const etat = (await this.g.legacy.recompose())?.data ?? {};
    return lignes(etat, smsi)
      .filter((i) => utilisees(i).some((m) => ids.includes(m)))
      .map((i) => ({
        id: String(i.id),
        nom: nomDe(i),
        valeur: formatValeurIndicateur(i, valeurIndicateur(i, etat).v),
        cible: etatIndicateur(i, etat) === 'undef' ? '' : `${String(i.dir)} ${formatValeurIndicateur(i, i.target)}`,
        etat: etatIndicateur(i, etat),
      }));
  }

  /** Métriques à présenter dans le formulaire de validation, avec leurs relevés des échéances précédentes. */
  async aRenseigner(
    smsi: string,
    ids: readonly string[],
    occurrence: { data: Record<string, unknown> },
  ): Promise<MetriqueAttendue[]> {
    const metriques = await this.attendues(smsi, ids);
    if (!metriques.length) return [];
    const { rows } = await this.g.db.q<{ id: string; valeur: number; date: string }>(
      `SELECT id, valeur, date FROM (
         SELECT metrique_id AS id, valeur, to_char(date,'YYYY-MM-DD') AS date,
                row_number() OVER (PARTITION BY metrique_id ORDER BY metriques_releves.date DESC, created_at DESC) AS rang
         FROM metriques_releves WHERE metrique_id = ANY($1::uuid[]) AND metriques_releves.date < $2::date
       ) r WHERE rang <= $3 ORDER BY date, rang DESC`,
      [metriques.map((m) => m.id), dateReleve(occurrence.data.dueAt), PRECEDENTS],
    );
    const indicateurs = lignes((await this.g.legacy.recompose())?.data ?? {}, smsi);
    return metriques.map((m) => ({
      ...m,
      cible: cibleDe(indicateurs, m.id),
      precedents: rows.filter((r) => r.id === m.id).map(({ valeur, date }) => ({ valeur, date })),
    }));
  }

  /** Inscrit les relevés d'une occurrence validée, dans la transaction de sa validation. « Réalisée » exige toutes les
      métriques de la tâche ; un autre résultat n'en admet aucune et retire ceux d'une validation rouverte. Revalider
      remplace le relevé de la même échéance : la valeur d'origine reste au journal de validation. */
  async enregistrer(
    c: Client,
    smsi: string,
    occurrence: { id: string; data: Record<string, unknown> },
    ids: readonly string[],
    validation: Pick<ValidationOccurrenceBody, 'result' | 'mesures'>,
    user: SessionUser,
    ip: string,
  ): Promise<MesureValidation[]> {
    const realisee = validation.result === 'ok';
    const saisies = realisee ? validation.mesures : [];
    // Tâche sans métrique, et qui n'en a jamais relevé pour cette échéance : rien à écrire ni à verrouiller.
    if (!ids.length && !saisies.length) {
      const deja = await c.query('SELECT 1 FROM metriques_releves WHERE occurrence_id=$1 LIMIT 1', [occurrence.id]);
      if (!deja.rowCount) return [];
    }
    await verrouillerEtat(c);
    const attendues = realisee ? await this.attendues(smsi, ids, c) : [];
    const parId = new Map(saisies.map((m) => [m.id, m.value]));
    if (saisies.some((m) => !attendues.some((x) => x.id === m.id)))
      throw new HttpError(422, 'Les métriques de cette tâche ont changé : rechargez la fiche avant de valider.');
    const manquantes = attendues.filter((m) => !parId.has(m.id));
    if (manquantes.length)
      throw new HttpError(422, `Renseignez les métriques de la tâche : ${manquantes.map((m) => m.nom).join(', ')}.`);
    const lus = attendues.map((m) => {
      const lu = lireReleve(parId.get(m.id)!, m.unite);
      if ('erreur' in lu) throw new HttpError(422, `${m.nom} : ${lu.erreur}`);
      return { ...m, valeur: lu.valeur };
    });
    const retires = await c.query<{ id: string }>(
      'DELETE FROM metriques_releves WHERE occurrence_id=$1 RETURNING metrique_id AS id',
      [occurrence.id],
    );
    const date = dateReleve(occurrence.data.dueAt);
    for (const m of lus)
      await c.query(
        'INSERT INTO metriques_releves(metrique_id, occurrence_id, date, valeur, created_by) VALUES ($1,$2,$3,$4,$5)',
        [m.id, occurrence.id, date, m.valeur, user.username],
      );
    const touchees = new Set([...retires.rows.map((r) => r.id), ...lus.map((m) => m.id)]);
    if (touchees.size) await this.recalculer(c, smsi, touchees, occurrence.id, user, ip);
    return lus.map((m) => ({ id: m.id, nom: m.nom, valeur: formatNombreUnite(m.valeur, m.unite) }));
  }

  /* -------------------------------------------------------------------------------- Indicateur à formule */

  /** Remet à jour les indicateurs dont la formule utilise une de ces métriques. L'état n'est pas réécrit s'il n'y en a pas. */
  private async recalculer(
    c: Client,
    smsi: string,
    touchees: ReadonlySet<string>,
    occurrence: string,
    user: SessionUser,
    ip: string,
  ) {
    const etat = await this.g.legacy.recompose(c);
    if (!etat) return;
    const suivants = new Map<JsonObject, JsonObject>();
    for (const i of lignes(etat.data, smsi))
      if (utilisees(i).some((id) => touchees.has(id)))
        suivants.set(i, {
          ...(await this.calculer(c, smsi, i)),
          updatedAt: new Date().toISOString(),
          updatedBy: user.username,
        });
    if (!suivants.size) return;
    etat.data.indicators = (etat.data.indicators as unknown[]).map((i) =>
      isObject(i) ? (suivants.get(i) ?? i) : i,
    ) as never;
    const r = await this.g.legacy.nativeWrite(c, etat.data, user, etat.version);
    if (r.conflict) throw new HttpError(412, 'Le registre a changé. Rechargez avant de valider.');
    for (const i of suivants.keys()) {
      const ref = `legacy:indicators:${String(i.id)}`;
      await this.g.db.audit(user, ip, 'pilotage.indicators.recalcule', ref, { version: r.version, occurrence }, c);
      await this.g.notify(c, ref, r.version, smsi, GRC_MODULES.indicator, user.username);
    }
  }

  /** Indicateur avec ses mesures recalculées depuis tous les relevés. Les mesures saisies à la main avant la formule sont
      gardées ; les mesures calculées partent avec la formule. */
  async calculer(c: Client, smsi: string, i: JsonObject): Promise<JsonObject> {
    const saisies = (Array.isArray(i.values) ? (i.values as unknown[]) : []).filter(
      (v) => !(isObject(v) && v.calculee === true),
    );
    const suivant: JsonObject = { ...i, values: saisies as never };
    if (isObject(i.pilotage)) {
      const { values: _copie, ...reste } = i.pilotage as JsonObject;
      suivant.pilotage = reste;
    }
    if (!formuleDe(i)) {
      delete suivant.formule;
      delete suivant.unite;
      return suivant;
    }
    if (i.calc && i.auto !== false)
      throw new HttpError(422, 'Cet indicateur est calculé automatiquement : il ne peut pas avoir de formule.');
    const lu = lireFormule(formuleDe(i));
    if ('erreur' in lu) throw new HttpError(422, lu.erreur);
    const ids = metriquesDe(lu.expression);
    const connues = new Set((await this.duPerimetre(smsi, c)).map((m) => m.id));
    if (ids.some((id) => !connues.has(id)))
      throw new HttpError(422, 'Une métrique de la formule n’existe pas dans ce périmètre.');
    if (typeof i.target === 'string' && i.target)
      throw new HttpError(422, 'La cible d’un indicateur à formule est un nombre.');
    const points = serieFormule(lu.expression, await this.releves(ids, c)).map((p) => ({
      date: p.date,
      v: p.valeur,
      note: 'Calculée à partir des métriques',
      calculee: true,
    }));
    suivant.values = [...saisies, ...points] as never;
    return suivant;
  }
}
