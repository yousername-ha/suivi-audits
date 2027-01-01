/* « Mon travail » (ADR 0125) : ce qui attend une réponse de la personne, tous périmètres confondus, et l'origine de chaque
   élément. Aucune écriture ici, sauf « Je m'en charge », qui dit qui s'occupe d'un élément de groupe sans donner de droit.
   Un élément attend la personne :
   - s'il lui est attribué, en personne, par un groupe ou par une fonction ;
   - s'il lui a été ouvert par un rôle de contributeur sur l'élément ou sur sa tâche récurrente ;
   - s'il n'est attribué à personne et que son registre lui est attribué, ou qu'elle en est contributrice.
   Un élément attribué à quelqu'un d'autre n'attend donc pas les autres contributeurs du registre. */
import {
  etatAcceptation,
  fenetreOccurrence,
  GRC_LABELS,
  GRC_MODULES,
  jourParis,
  SeriesData,
  TRAVAIL_JOURS_TRAITES,
  TRAVAIL_LIMITE,
  type DetailTravail,
  type ElementTraite,
  type ElementTravail,
  type GrcKind,
  type GrcObject,
  type MonTravail,
  type ResponsableRef,
} from '@suivi/shared';
import { isObject } from '@suivi/shared/legacy';
import { sql } from 'kysely';
import { PorteeLecture } from '../acces/portee.js';
import type { SessionUser } from '../auth.js';
import { HttpError } from '../http/errors.js';
import { occurrenceValidee } from './cartes.js';
import type { Grc } from './core.js';
import { designe, elementAttribue } from './registres.js';

/** L'élément n'est attribué à personne. */
const SANS_RESPONSABLE = sql<boolean>`(COALESCE(o.data->>'ownerId', '') = '' AND jsonb_typeof(o.data->'responsable') IS DISTINCT FROM 'object')`;
/** L'état de l'action est terminal dans la politique de son périmètre (`p`). */
const TERMINEE = sql<boolean>`EXISTS (SELECT 1 FROM jsonb_array_elements(p.definition->'statuses') st
  WHERE st->>'id' = o.data->>'status' AND st->>'terminal' = 'true')`;
const LIBELLE_ETAT = sql<
  string | null
>`(SELECT st->>'label' FROM jsonb_array_elements(p.definition->'statuses') st WHERE st->>'id' = o.data->>'status' LIMIT 1)`;
/** Nom du groupe ou de la fonction à qui l'élément est confié. */
const EQUIPE = sql<string | null>`CASE o.data->'responsable'->>'type'
  WHEN 'groupe' THEN (SELECT name FROM groups WHERE id::text = o.data->'responsable'->>'id')
  WHEN 'fonction' THEN (SELECT name FROM fonctions WHERE id::text = o.data->'responsable'->>'id') END`;
const SUJET = sql<string>`(o.data->'responsable'->>'type') || ':' || (o.data->'responsable'->>'id')`;

const contributeurDirect = (userId: string) => sql<boolean>`EXISTS (SELECT 1 FROM droits_ressources d
  WHERE d.role = 'contributeur'
    AND ((d.subject_type = 'utilisateur' AND d.subject_id = ${userId}::uuid)
      OR (d.subject_type = 'groupe' AND d.subject_id IN (SELECT group_id FROM user_groups WHERE user_id = ${userId}::uuid)))
    AND ((d.resource_type = 'objet' AND d.resource_id::text IN (o.id::text, o.data->>'seriesId'))
      OR (d.resource_type = 'registre' AND d.resource_id = o.registre_id AND ${SANS_RESPONSABLE})))`;

interface LigneDecision {
  id: string;
  smsi: string;
  nom: string;
  strategie: string;
  niveau: string | null;
  decision: { result: string; until: string | null; par: string; le: string } | null;
}
/** Ordre d'affichage de l'origine : du plus général (l'exigence) au plus proche (la mesure). */
const RANG_ORIGINE: Partial<Record<string, number>> = {
  requirement: 0,
  risk: 1,
  nonconformity: 1,
  incident: 1,
  objective: 1,
  risk_study: 1,
  operational_scenario: 2,
  treatment: 2,
  measure: 3,
  control: 3,
};
const jourDe = (iso: string) => jourParis(new Date(iso));

export class GrcMonTravail {
  constructor(private readonly g: Grc) {}

  /** Actions et occurrences du registre avec leur politique, avant tout filtre de personne. */
  private base() {
    return this.g.db.k
      .selectFrom('grc_objects as o')
      .innerJoin('registres as r', 'r.id', 'o.registre_id')
      .innerJoin('grc_smsis as s', 's.id', 'o.smsi_id')
      .innerJoin('business_policy_versions as p', 'p.version', 's.business_version')
      .leftJoin('prises_en_charge as pc', (j) => j.onRef('pc.objet_id', '=', 'o.id').on('pc.sujet', '=', SUJET))
      .leftJoin('users as pu', (j) => j.onRef('pu.id', '=', 'pc.user_id').on('pu.disabled', '=', false))
      .select([
        'o.id',
        'o.name as nom',
        'o.smsi_id as smsi',
        'o.registre_id as registreId',
        'r.name as registre',
        's.name as perimetre',
        sql<string | null>`o.data->>'dueAt'`.as('echeance'),
        sql<string | null>`NULLIF(o.data->>'seriesId', '')`.as('serie'),
        LIBELLE_ETAT.as('etat'),
        EQUIPE.as('equipe'),
        'pu.id as prisParId',
        sql<string | null>`COALESCE(NULLIF(pu.display_name, ''), pu.username)`.as('prisPar'),
      ])
      .where('o.kind', '=', 'action')
      .where('o.archived', '=', false);
  }

  async lister(user: SessionUser): Promise<MonTravail> {
    const portee = PorteeLecture.pour(this.g, user);
    const depuis = new Date(Date.now() - TRAVAIL_JOURS_TRAITES * 86400000);
    const actif = await this.g.modules.assert(GRC_MODULES.action).then(
      () => true,
      () => false, // module désactivé : ni tâche ni action
    );
    const aFaire = actif
      ? await this.base()
          .where('r.archived', '=', false)
          .where(sql<boolean>`NOT ${TERMINEE}`)
          .where(sql<boolean>`NOT ${occurrenceValidee}`)
          .where((eb) =>
            eb.or([
              elementAttribue(sql.ref('o.data'), user.id),
              contributeurDirect(user.id),
              eb.and([SANS_RESPONSABLE, designe(sql.ref('r.responsable'), user.id)]),
            ]),
          )
          .orderBy(sql`o.data->>'dueAt'`, (ob) => ob.asc().nullsLast())
          .orderBy('o.id')
          .limit(TRAVAIL_LIMITE + 1)
          .execute()
      : [];
    // Réponses récentes de la personne : validations encore en vigueur, actions qu'elle a menées à un état terminal.
    const traitees = actif
      ? await this.base()
          .leftJoinLateral(
            (eb) =>
              eb
                .selectFrom('occurrence_validations as ov')
                .select(['ov.result', 'ov.kind', 'ov.created_by as par', 'ov.created_at as le'])
                .whereRef('ov.objet_id', '=', 'o.id')
                .orderBy('ov.seq', 'desc')
                .limit(1)
                .as('v'),
            (j) => j.onTrue(),
          )
          .select(['v.result', sql<Date>`COALESCE(v.le, o.updated_at)`.as('le')])
          .where((eb) =>
            eb.or([
              eb.and([eb('v.kind', '=', 'validation'), eb('v.par', '=', user.username), eb('v.le', '>=', depuis)]),
              eb.and([
                sql<boolean>`NULLIF(o.data->>'seriesId', '') IS NULL`,
                TERMINEE,
                eb('o.updated_by', '=', user.username),
                eb('o.updated_at', '>=', depuis),
              ]),
            ]),
          )
          .orderBy('le', 'desc')
          .limit(TRAVAIL_LIMITE)
          .execute()
      : [];
    const toutes = [...aFaire.slice(0, TRAVAIL_LIMITE), ...traitees];
    // Contrôle d'accès de chaque ligne, comme pour une lecture unitaire (les droits de registre font foi).
    const regs = await this.g.registres.parIds(toutes.map((l) => l.registreId!));
    const droits = await this.g.registres.droitsGroupes(
      user,
      [...regs.values()],
      toutes.map((l) => l.id),
    );
    const perimetres = await portee.perimetresLisibles();
    const fenetres = await this.fenetres(aFaire.flatMap((l) => (l.serie ? [l.serie] : [])));
    const element = (l: (typeof toutes)[number]): ElementTravail => ({
      id: l.id,
      nature: l.serie ? 'tache' : 'action',
      smsiId: l.smsi,
      nom: l.nom,
      lieu: perimetres.has(l.smsi) ? l.perimetre : l.registre,
      echeance: l.echeance,
      etat: l.serie ? null : l.etat,
      equipe: l.equipe
        ? { nom: l.equipe, prisPar: l.prisParId ? { nom: l.prisPar ?? '', moi: l.prisParId === user.id } : null }
        : null,
      fermeeLe: null,
      peutGerer: droits.peut(regs.get(l.registreId!)!, l.id, 'gerer', GRC_MODULES.action),
    });
    const items: ElementTravail[] = [];
    for (const l of aFaire.slice(0, TRAVAIL_LIMITE)) {
      const reg = regs.get(l.registreId!);
      if (!reg || !droits.peut(reg, l.id, 'contribuer', GRC_MODULES.action)) continue;
      const fenetre =
        l.serie && l.echeance && fenetres.has(l.serie)
          ? fenetreOccurrence(fenetres.get(l.serie)!.recurrence, l.echeance)
          : null;
      // Fenêtre de réalisation pas encore ouverte : rien à répondre pour l'instant.
      if (fenetre?.etat === 'a_venir') continue;
      items.push({ ...element(l), fermeeLe: fenetre?.etat === 'fermee' ? fenetre.fermeLe : null });
    }
    const traites: ElementTraite[] = [];
    for (const l of traitees) {
      const reg = regs.get(l.registreId!);
      if (!reg || !droits.peut(reg, l.id, 'lire', GRC_MODULES.action)) continue;
      traites.push({ ...element(l), reponse: (l.serie ? l.result : l.etat) ?? '', le: new Date(l.le).toISOString() });
    }
    const decisions = await this.decisions(user, depuis);
    const jour = (e: ElementTravail) => (e.echeance ? jourDe(e.echeance) : '9999');
    return {
      items: [...items, ...decisions.items].sort((a, b) => jour(a).localeCompare(jour(b))),
      traites: [...traites, ...decisions.traites].sort((a, b) => b.le.localeCompare(a.le)),
      decide: decisions.decide,
      tronque: aFaire.length > TRAVAIL_LIMITE,
    };
  }

  private async fenetres(series: string[]): Promise<Map<string, SeriesData>> {
    if (!series.length) return new Map();
    const lignes = await this.g.db.k
      .selectFrom('grc_objects')
      .select(['id', 'data'])
      .where('kind', '=', 'task_series')
      .where('id', 'in', [...new Set(series)])
      .execute();
    return new Map(lignes.map((l) => [l.id, SeriesData.parse(l.data)]));
  }

  /** Acceptations de risque à décider, ou échues, dans les périmètres où la personne peut en décider : droit d'administrer le
      Pilotage et écriture sur le périmètre, comme l'exige l'enregistrement de la décision. Un risque sans niveau résiduel
      apprécié n'est pas proposé : la décision serait refusée. */
  private async decisions(
    user: SessionUser,
    depuis: Date,
  ): Promise<{ items: ElementTravail[]; traites: ElementTraite[]; decide: boolean }> {
    const rien = { items: [], traites: [], decide: false };
    try {
      await this.g.permission(user, 'pilotage', 'administrer');
    } catch (e) {
      if (e instanceof HttpError) return rien;
      throw e;
    }
    const smsis = new Map((await this.g.listSmsis(user)).map((s) => [s.id, s.name]));
    const acces = await this.g.accesPerimetres([...smsis.keys()], user, await this.g.isAdmin(user));
    const ids = [...acces].filter(([, a]) => a.ecriture).map(([id]) => id);
    if (!ids.length) return rien;
    // Dernière décision et dernière appréciation de chaque risque : sous-requêtes corrélées, SQL paramétré (ADR 0062 § 5).
    const lignes = (
      await this.g.db.q<LigneDecision>(
        `SELECT x.* FROM (
           SELECT o.id, o.smsi_id AS smsi, o.name AS nom, COALESCE(o.data->>'strategy','') AS strategie,
             (SELECT e.result->'residual'->>'label' FROM grc_risk_evaluations e WHERE e.risk_id=o.id ORDER BY e.revision DESC LIMIT 1) AS niveau,
             (SELECT jsonb_build_object('result',d.result,'until',d.terms->>'until','par',d.created_by,'le',d.created_at)
                FROM pilotage_decisions d WHERE d.smsi_id=o.smsi_id AND d.source_ref='object:'||o.id AND d.operation='risk_acceptance'
                ORDER BY d.created_at DESC,d.id DESC LIMIT 1) AS decision
           FROM grc_objects o WHERE o.kind='risk' AND NOT o.archived AND o.smsi_id=ANY($1::uuid[])) x
         WHERE (x.strategie='accept' AND x.niveau IS NOT NULL
             AND (x.decision IS NULL OR (x.decision->>'result'='accepted' AND x.decision->>'until'<$2)))
           OR (x.decision->>'par'=$3 AND (x.decision->>'le')::timestamptz>=$4)
         ORDER BY x.decision->>'until' NULLS LAST, x.nom, x.id LIMIT $5`,
        [ids, jourParis(), user.username, depuis, TRAVAIL_LIMITE],
      )
    ).rows;
    const items: ElementTravail[] = [];
    const traites: ElementTraite[] = [];
    for (const l of lignes) {
      const etat = etatAcceptation(l.strategie, l.decision, jourParis());
      const e: ElementTravail = {
        id: l.id,
        nature: 'decision',
        smsiId: l.smsi,
        nom: l.nom,
        lieu: smsis.get(l.smsi) ?? '',
        echeance: etat === 'echue' ? (l.decision?.until ?? null) : null,
        etat: null,
        equipe: null,
        fermeeLe: null,
        peutGerer: true,
      };
      if (etat === 'a_decider' || etat === 'echue') items.push(e);
      else if (l.decision)
        traites.push({ ...e, reponse: l.decision.result, le: new Date(l.decision.le).toISOString() });
    }
    return { items, traites, decide: true };
  }

  /** Élément lisible par la personne : action ou occurrence par son registre, risque par le Pilotage. */
  private async lisible(smsi: string, id: string, user: SessionUser): Promise<GrcObject> {
    const o = await this.g.raw(id);
    if (!o || o.smsiId !== smsi || o.archived) throw new HttpError(404, 'Élément introuvable ou non accessible.');
    if (o.kind === 'action' && o.registreId) await this.g.registres.exigerElement(user, o, 'lire');
    else if (o.kind === 'risk') await this.g.object(smsi, id, user);
    else throw new HttpError(404, 'Élément introuvable ou non accessible.');
    return o;
  }

  async detail(smsi: string, id: string, user: SessionUser): Promise<DetailTravail> {
    const o = await this.lisible(smsi, id, user);
    const portee = PorteeLecture.pour(this.g, user);
    const base = {
      id,
      version: o.version,
      etat: o.kind === 'action' && !o.data.seriesId ? String(o.data.status ?? '') : null,
      description: typeof o.data.description === 'string' ? o.data.description : '',
      origine: await this.origine(portee, o),
    };
    if (o.kind === 'risk') {
      const e = await this.g.db.k
        .selectFrom('grc_risk_evaluations')
        .select(sql<string | null>`result->'residual'->>'label'`.as('niveau'))
        .where('risk_id', '=', id)
        .orderBy('revision', 'desc')
        .limit(1)
        .executeTakeFirst();
      const raison = typeof o.data.acceptanceReason === 'string' ? o.data.acceptanceReason.trim() : '';
      return {
        ...base,
        origine: [...base.origine, ...(raison ? [{ type: 'Raison de la demande', nom: raison }] : [])],
        etats: [],
        dernier: null,
        niveauResiduel: e?.niveau ?? null,
      };
    }
    if (o.data.seriesId) return { ...base, etats: [], dernier: null, niveauResiduel: null };
    const politique = (await this.g.politiqueDe(smsi)).definition;
    const c = await this.g.db.k
      .selectFrom('contributions_elements')
      .select(['comment', 'created_by', 'created_at'])
      .where('objet_id', '=', id)
      .where('comment', '<>', '')
      .orderBy('seq', 'desc')
      .limit(1)
      .executeTakeFirst();
    return {
      ...base,
      etats: politique.statuses.map(({ id: s, label, terminal }) => ({
        id: s,
        label,
        terminal,
        permis: s === o.data.status || politique.transitions.some((t) => t.from === o.data.status && t.to === s),
      })),
      dernier: c ? { texte: c.comment, par: c.created_by, le: c.created_at.toISOString() } : null,
      niveauResiduel: null,
    };
  }

  /** Éléments reliés que la personne peut lire, un par rang (RANG_ORIGINE). Un lien illisible est simplement omis. */
  private async origine(portee: PorteeLecture, o: GrcObject): Promise<DetailTravail['origine']> {
    const moi = 'object:' + o.id;
    const refs = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
    const candidats: string[] = [];
    if (o.kind === 'risk') candidats.push(...refs([o.data.studyRef, o.data.scenarioRef]), ...refs(o.data.refs));
    for (const l of await this.g.db.k
      .selectFrom('grc_links')
      .select(['source_ref', 'target_ref'])
      .where('smsi_id', '=', o.smsiId)
      .where((eb) => eb.or([eb('source_ref', '=', moi), eb('target_ref', '=', moi)]))
      .orderBy('created_at')
      .limit(30)
      .execute())
      candidats.push(l.source_ref === moi ? l.target_ref : l.source_ref);
    if (o.data.seriesId) {
      const serie = await this.g.raw(String(o.data.seriesId));
      if (serie) candidats.push(...refs(serie.data.refs));
    }
    const parRang = new Map<number, { type: string; nom: string }>();
    const vus = new Set([moi]);
    const ajouter = async (ref: string, suivre: boolean) => {
      if (!ref || vus.has(ref) || ref.startsWith('document:')) return;
      vus.add(ref);
      const r = await portee.resoudreSiLisible(o.smsiId, ref);
      const rang = r ? RANG_ORIGINE[r.kind] : undefined;
      if (!r || rang === undefined) return;
      if (!parRang.has(rang)) parRang.set(rang, { type: GRC_LABELS[r.kind as GrcKind] ?? r.kind, nom: r.name });
      // Un pas de plus : l'exigence d'une mesure, le risque d'un traitement.
      if (suivre && isObject(r.data))
        for (const suite of [...refs(r.data.riskRefs), ...refs(r.data.refs)].slice(0, 5)) await ajouter(suite, false);
    };
    for (const ref of candidats.slice(0, 20)) await ajouter(ref, true);
    return [...parRang].sort(([a], [b]) => a - b).map(([, v]) => v);
  }

  /** « Je m'en charge » (`prendre`) ou « Rendre au groupe ». Réservé aux membres du groupe ou de la fonction à qui l'élément
      est confié ; un élément déjà pris se rend d'abord, par la personne qui l'a pris ou par qui le gère. */
  async prendreEnCharge(smsi: string, id: string, prendre: boolean, user: SessionUser, ip: string) {
    return this.g.db.tx(async (c, k) => {
      const o = await this.g.raw(id, c, true);
      if (!o || o.smsiId !== smsi || o.kind !== 'action' || o.archived || !o.registreId)
        throw new HttpError(404, 'Élément introuvable ou non accessible.');
      const reg = await this.g.registres.exigerElement(user, o, 'contribuer', c);
      const resp = o.data.responsable as ResponsableRef | null | undefined;
      if (!resp || resp.type === 'utilisateur')
        throw new HttpError(422, 'Seul un élément confié à un groupe ou à une fonction se prend en charge.');
      const sujet = `${resp.type}:${resp.id}`;
      const actuel = await k
        .selectFrom('prises_en_charge as pc')
        .innerJoin('users as u', 'u.id', 'pc.user_id')
        .select(['pc.user_id as id', sql<string>`COALESCE(NULLIF(u.display_name, ''), u.username)`.as('nom')])
        .where('pc.objet_id', '=', id)
        .where('pc.sujet', '=', sujet)
        .where('u.disabled', '=', false)
        .executeTakeFirst();
      if (prendre) {
        if (actuel?.id === user.id) return { pris: true };
        if (actuel) throw new HttpError(409, `${actuel.nom} s’en charge déjà.`);
        const membre = await k
          .selectFrom('grc_objects as o')
          .select(designe(sql`o.data->'responsable'`, user.id).as('ok'))
          .where('o.id', '=', id)
          .executeTakeFirst();
        if (!membre?.ok) throw new HttpError(403, 'Cet élément est confié à un groupe dont vous ne faites pas partie.');
        await k
          .insertInto('prises_en_charge')
          .values({ objet_id: id, user_id: user.id, sujet })
          .onConflict((oc) => oc.column('objet_id').doUpdateSet({ user_id: user.id, sujet, created_at: new Date() }))
          .execute();
      } else {
        if (!actuel) return { pris: false };
        if (actuel.id !== user.id && !(await this.g.registres.peut(user, reg, id, 'gerer', c)))
          throw new HttpError(
            403,
            `${actuel.nom} s’en charge : seule cette personne ou un gestionnaire peut le rendre.`,
          );
        await k.deleteFrom('prises_en_charge').where('objet_id', '=', id).execute();
      }
      await this.g.db.audit(user, ip, prendre ? 'element.pris_en_charge' : 'element.rendu', id, { sujet }, c);
      await this.g.notify(c, id, o.version, smsi, GRC_MODULES.action, user.username);
      return { pris: prendre };
    }, user.username);
  }
}
