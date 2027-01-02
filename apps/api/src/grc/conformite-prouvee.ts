/* « Conformité prouvée » (ADR 0128) : exigences d'un référentiel, dans tous les périmètres que la personne peut ouvrir, avec ce
   qui est déclaré, couvert par une mesure et démontré par une preuve encore valable. Lecture seule : rien n'est enregistré, et
   aucun état ne passe d'un périmètre à l'autre (ADR 0041 § 6).
   Une preuve se cherche sur l'exigence, puis sur les mesures et les contrôles qui la mettent en œuvre :
   - test d'efficacité conforme de l'évaluation ;
   - preuve examinée et acceptée ;
   - contrôle réussi ;
   - tâche récurrente « Réalisée » avec une pièce jointe ou des relevés.
   Un élément que la personne ne peut pas lire n'est pas compté ; la réponse le dit (`partiel`). */
import {
  codeEtNom,
  etatPreuve,
  evaluationEffective,
  exclusionInterdite,
  GRC_MODULES,
  jourParis,
  plusUnAn,
  SeriesData,
  validiteOccurrence,
  type ConformiteProuvee,
  type DetailExigenceProuvee,
  type EtatPreuve,
  type EvaluationExigence,
  type GrcKind,
  type PreuveExigence,
} from '@suivi/shared';
import { PorteeLecture } from '../acces/portee.js';
import type { SessionUser } from '../auth.js';
import { HttpError } from '../http/errors.js';
import { requirementRef } from './couverture.js';
import type { Grc } from './core.js';

const KINDS = ['measure', 'control', 'evidence', 'task_series'] as const;
interface Fiche {
  id: string;
  smsi: string;
  kind: (typeof KINDS)[number];
  nom: string;
  data: Record<string, unknown>;
  registre_id: string | null;
  /** Jour de la dernière acceptation de la preuve. */
  acceptee: string | null;
}
interface Realisation {
  serie: string;
  id: string;
  echeance: string;
  le: Date;
}
type Exigences = NonNullable<Awaited<ReturnType<Grc['copies']['effective']>>>;
const texte = (v: unknown) => (typeof v === 'string' ? v : '');
const refsDe = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
/** Une mesure dont l'état n'est pas renseigné compte comme en place : l'état est facultatif (ADR 0118). */
const enPlace = (f: Fiche) => f.kind !== 'measure' || ['', 'in_place'].includes(texte(f.data.implementationState));

/** Éléments d'un périmètre et leurs liens, pour remonter d'une exigence à ses mesures et à ses preuves. */
class Dossier {
  /** Cible → fiches qui la mettent en œuvre ou la démontrent. */
  private readonly vers = new Map<string, Set<string>>();
  constructor(
    private readonly fiches: ReadonlyMap<string, Fiche>,
    private readonly masquees: ReadonlySet<string>,
    private readonly realisations: ReadonlyMap<string, Realisation>,
    liens: readonly { source: string; cible: string }[],
  ) {
    const ajouter = (cible: string, source: string) => {
      const s = this.vers.get(cible);
      if (s) s.add(source);
      else this.vers.set(cible, new Set([source]));
    };
    for (const l of liens) ajouter(l.cible, l.source);
    // Une tâche, un contrôle ou une preuve cite aussi ce qu'il concerne dans sa fiche.
    for (const f of fiches.values())
      if (f.kind !== 'measure') for (const r of refsDe(f.data.refs)) ajouter(r, 'object:' + f.id);
  }

  /** `sauf` : élément ignoré, avec ce qui ne passe que par lui (« et si cette mesure s'arrêtait ? », ADR 0129). */
  exigence(ref: string, sauf?: string) {
    const mesures: Fiche[] = [];
    const sources = new Map<string, Fiche>();
    let partiel = false;
    const vus = new Set<string>();
    const suivre = (cible: string, rang: number) => {
      for (const s of this.vers.get(cible) ?? []) {
        if (s === sauf || vus.has(s)) continue;
        vus.add(s);
        if (this.masquees.has(s)) {
          partiel = true;
          continue;
        }
        const f = this.fiches.get(s);
        if (!f) continue; // action, traitement, fiche archivée : ni mesure ni preuve
        if (rang === 0 && f.kind !== 'evidence') mesures.push(f);
        if (f.kind !== 'measure') sources.set(f.id, f);
        // Ce qui n'est pas encore en place ne transmet aucune preuve. Exigence, mesure, contrôle, preuve : trois pas.
        if (enPlace(f) && rang < 2) suivre(s, rang + 1);
      }
    };
    suivre(ref, 0);
    return { mesures, sources: [...sources.values()], partiel };
  }

  preuve(f: Fiche): PreuveExigence | null {
    const d = f.data;
    if (f.kind === 'evidence') {
      if (d.status !== 'validated' || !f.acceptee) return null;
      return {
        nature: 'preuve',
        id: f.id,
        nom: f.nom,
        le: f.acceptee,
        jusquau: texte(d.validUntil) || plusUnAn(f.acceptee),
      };
    }
    if (f.kind === 'control') {
      const le = texte(d.performedAt).slice(0, 10);
      if (d.result !== 'pass' || !le) return null;
      const suivante = texte(d.dueAt);
      return { nature: 'controle', id: f.id, nom: f.nom, le, jusquau: suivante > le ? suivante : plusUnAn(le) };
    }
    const r = f.kind === 'task_series' ? this.realisations.get(f.id) : undefined;
    if (!r) return null;
    return {
      nature: 'tache',
      id: r.id,
      nom: f.nom,
      le: jourParis(new Date(r.le)),
      jusquau: validiteOccurrence(SeriesData.parse(f.data).recurrence, jourParis(new Date(r.echeance))),
    };
  }
}

export class GrcConformiteProuvee {
  constructor(private readonly g: Grc) {}

  async lister(user: SessionUser, demande?: string): Promise<ConformiteProuvee> {
    await this.g.permission(user, 'conformite', 'lire');
    const smsis = await this.g.listSmsis(user);
    const effectives = new Map<string, Awaited<ReturnType<Grc['copies']['effectives']>>>();
    for (const s of smsis) effectives.set(s.id, await this.g.copies.effectives(s.id));
    const presents = new Set([...effectives.values()].flatMap((m) => [...m.keys()]));
    const catalogue = presents.size
      ? await this.g.db.k
          .selectFrom('lib_frameworks')
          .select(['id', 'name as nom', 'identifier'])
          .where('id', 'in', [...presents])
          .orderBy('name')
          .execute()
      : [];
    const referentiels = catalogue.map(({ id, nom }) => ({ id, nom }));
    // L'ISO/IEC 27001 d'abord : c'est le référentiel du système de management.
    const referentielId =
      demande ?? (catalogue.find((f) => /^iso-27001/.test(f.identifier)) ?? catalogue[0])?.id ?? null;
    const rien = { referentiels, referentielId, perimetres: [], domaines: [], exigences: [], partiel: false };
    if (!referentielId) return rien;
    if (!presents.has(referentielId)) throw new HttpError(404, 'Référentiel non suivi dans vos périmètres.');
    const retenus = smsis.flatMap((s) => {
      const e = effectives.get(s.id)?.get(referentielId);
      return e ? [{ id: s.id, nom: s.name, e }] : [];
    });
    const dossiers = await this.dossiers(
      user,
      retenus.map((r) => r.id),
    );
    const domaines = new Map<string, string>();
    const lignes = new Map<string, ConformiteProuvee['exigences'][number]>();
    let partiel = false;
    for (const [i, r] of retenus.entries()) {
      for (const d of r.e.definition.domains) if (!domaines.has(d.id)) domaines.set(d.id, d.label);
      const evaluer = await this.evaluations(r.id, referentielId, r.e);
      for (const q of r.e.definition.requirements) {
        const x = this.etat(dossiers.get(r.id)!, r.e, q.id, evaluer(q.id));
        partiel ||= x.partiel;
        let l = lignes.get(q.id);
        if (!l)
          lignes.set(
            q.id,
            (l = {
              id: q.id,
              ...codeEtNom(q.id, q.title),
              domaine: q.domain,
              etats: retenus.map((): EtatPreuve | null => null),
            }),
          );
        l.etats[i] = x.etat;
      }
    }
    return {
      referentiels,
      referentielId,
      perimetres: retenus.map(({ id, nom }) => ({ id, nom })),
      domaines: [...domaines].map(([id, nom]) => ({ id, nom })),
      exigences: [...lignes.values()],
      partiel,
    };
  }

  async detail(
    smsi: string,
    frameworkId: string,
    requirementId: string,
    user: SessionUser,
  ): Promise<DetailExigenceProuvee> {
    await this.g.permission(user, 'conformite', 'lire');
    await this.g.access(smsi, user);
    const e = await this.g.copies.effective(smsi, frameworkId);
    const exigence = e?.definition.requirements.find((r) => r.id === requirementId);
    if (!e || !exigence) throw new HttpError(404, 'Exigence inconnue dans ce périmètre.');
    const evaluation = (await this.evaluations(smsi, frameworkId, e))(requirementId);
    const x = this.etat((await this.dossiers(user, [smsi])).get(smsi)!, e, requirementId, evaluation);
    const ref = requirementRef(frameworkId, e.effectif.version, requirementId);
    const portee = PorteeLecture.pour(this.g, user);
    const series = x.sources.filter((f) => f.kind === 'task_series');
    const prochaines = await this.prochaines(series.map((s) => s.id));
    const ecriture = (await this.g.accesPerimetres([smsi], user, await this.g.isAdmin(user))).get(smsi)?.ecriture;
    const droit = async (module: Parameters<Grc['permission']>[1]) =>
      !!ecriture && user.rights.can(module, 'modifier') && (await portee.peutLireModule(module));
    const agir = await droit(GRC_MODULES.action);
    return {
      id: requirementId,
      title: exigence.title,
      etat: x.etat,
      obligatoire: exclusionInterdite(e.definition, exigence.domain),
      evaluation,
      documentCite: await this.documentCite(smsi, requirementId),
      ref,
      mesures: x.mesures.map((f) => ({
        id: f.id,
        nom: f.nom,
        nature: f.kind === 'measure' ? 'mesure' : f.kind === 'control' ? 'controle' : 'tache',
        enPlace: enPlace(f),
      })),
      taches: series.map((f) => ({ id: f.id, nom: f.nom, prochaine: prochaines.get(f.id) ?? null })),
      preuve: x.preuve,
      testNonConforme: x.testNonConforme,
      action: await this.derniereAction(portee, smsi, ref),
      partiel: x.partiel,
      peut: {
        evaluer: await droit('conformite'),
        agir,
        // Relier une mesure lit aussi l'exigence, rangée dans le module Audit.
        relier: await droit(GRC_MODULES.measure),
        planifier: agir,
      },
    };
  }

  /** État des exigences `refs` d'un périmètre, avec et sans la mesure (« Fiche d'une mesure », ADR 0129). Une exigence d'une
      version que le périmètre ne suit plus est absente de la réponse. L'appelant a vérifié l'accès au périmètre. */
  async avecEtSans(
    user: SessionUser,
    smsi: string,
    mesure: string,
    refs: readonly string[],
  ): Promise<Map<string, { etat: EtatPreuve; sansElle: EtatPreuve; partiel: boolean }>> {
    const out = new Map<string, { etat: EtatPreuve; sansElle: EtatPreuve; partiel: boolean }>();
    const parReferentiel = new Map<string, { ref: string; version: string; id: string }[]>();
    for (const ref of refs) {
      const [type, fw, version, ...id] = ref.split(':');
      if (type !== 'requirement' || !fw || !version) continue;
      const l = parReferentiel.get(fw) ?? [];
      parReferentiel.set(fw, [...l, { ref, version, id: id.join(':') }]);
    }
    if (!parReferentiel.size) return out;
    const dossier = (await this.dossiers(user, [smsi])).get(smsi)!;
    for (const [fw, demandes] of parReferentiel) {
      const e = await this.g.copies.effective(smsi, fw);
      if (!e) continue;
      const connues = new Set(e.definition.requirements.map((r) => r.id));
      const evaluer = await this.evaluations(smsi, fw, e);
      for (const d of demandes) {
        if (d.version !== String(e.effectif.version) || !connues.has(d.id)) continue;
        const avec = this.etat(dossier, e, d.id, evaluer(d.id));
        const sans = this.etat(dossier, e, d.id, evaluer(d.id), 'object:' + mesure);
        out.set(d.ref, { etat: avec.etat, sansElle: sans.etat, partiel: avec.partiel });
      }
    }
    return out;
  }

  private etat(
    dossier: Dossier,
    e: Exigences,
    requirementId: string,
    evaluation: EvaluationExigence | null,
    sauf?: string,
  ) {
    const { mesures, sources, partiel } = dossier.exigence(
      requirementRef(e.effectif.frameworkId, e.effectif.version, requirementId),
      sauf,
    );
    const testNonConforme = evaluation?.testResult === 'non_conforme' ? evaluation.testedAt : null;
    const preuves = sources.flatMap((f) => dossier.preuve(f) ?? []);
    if (evaluation?.testResult === 'conforme' && evaluation.testedAt)
      preuves.push({
        nature: 'test',
        id: null,
        nom: 'Test d’efficacité',
        le: evaluation.testedAt,
        jusquau: plusUnAn(evaluation.testedAt),
      });
    const preuve =
      preuves
        .filter((p) => !testNonConforme || p.le > testNonConforme)
        .sort((a, b) => b.jusquau.localeCompare(a.jusquau) || b.le.localeCompare(a.le))[0] ?? null;
    return {
      etat: etatPreuve(
        {
          applicability: evaluation?.applicability ?? 'a_determiner',
          implementation: evaluation?.implementation ?? 'aucune',
          couverte: mesures.some(enPlace),
          preuveJusquau: preuve?.jusquau ?? null,
        },
        jourParis(),
      ),
      mesures,
      sources,
      preuve,
      testNonConforme,
      partiel,
    };
  }

  /** Évaluation de chaque exigence, sinon sa déclaration d'applicabilité : mêmes règles que la couverture. */
  private async evaluations(smsi: string, frameworkId: string, e: Exigences) {
    const enregistrees = await this.g.evaluations.courantes(smsi, [frameworkId]);
    const declaration = await this.g.couverture.declaration(smsi);
    const domaines = new Map(e.definition.requirements.map((r) => [r.id, r.domain]));
    return (id: string): EvaluationExigence | null => {
      const obligatoire = exclusionInterdite(e.definition, domaines.get(id) ?? '');
      return evaluationEffective<EvaluationExigence>(
        enregistrees.get(`${frameworkId}:${id}`) ?? declaration(id, obligatoire),
        obligatoire,
      );
    };
  }

  /** Mesures, contrôles, preuves et tâches de ces périmètres, leurs liens et leurs dernières réalisations. */
  private async dossiers(user: SessionUser, smsis: string[]): Promise<Map<string, Dossier>> {
    if (!smsis.length) return new Map();
    const lisible = await PorteeLecture.pour(this.g, user).predicatObjet();
    // Dernière acceptation d'une preuve : sous-requête corrélée, SQL paramétré (ADR 0062 § 5).
    const fiches = (
      await this.g.db.q<Fiche>(
        `SELECT o.id, o.smsi_id AS smsi, o.kind, o.name AS nom, o.data, o.registre_id,
           CASE WHEN o.kind='evidence' THEN (SELECT to_char(d.performed_on,'YYYY-MM-DD') FROM pilotage_decisions d
             WHERE d.smsi_id=o.smsi_id AND d.source_ref='object:'||o.id AND d.operation='proof_review' AND d.result='accepted'
             ORDER BY d.created_at DESC,d.id DESC LIMIT 1) END AS acceptee
         FROM grc_objects o WHERE o.smsi_id=ANY($1::uuid[]) AND o.kind=ANY($2::text[]) AND NOT o.archived ORDER BY o.name,o.id`,
        [smsis, KINDS],
      )
    ).rows;
    const liens = await this.g.db.k
      .selectFrom('grc_links')
      .select(['smsi_id as smsi', 'source_ref as source', 'target_ref as cible'])
      .where('smsi_id', 'in', smsis)
      .where('type', 'in', ['implements', 'demonstrates'])
      .execute();
    const vues = fiches.filter((f) => lisible({ kind: f.kind as GrcKind, registre_id: f.registre_id }));
    const realisations = await this.realisations(vues.filter((f) => f.kind === 'task_series').map((f) => f.id));
    const gardees = new Set(vues);
    return new Map(
      smsis.map((id) => [
        id,
        new Dossier(
          new Map(vues.filter((f) => f.smsi === id).map((f) => ['object:' + f.id, f])),
          new Set(fiches.filter((f) => f.smsi === id && !gardees.has(f)).map((f) => 'object:' + f.id)),
          realisations,
          liens.filter((l) => l.smsi === id),
        ),
      ]),
    );
  }

  /** Dernière occurrence « Réalisée » de chaque série qui laisse une trace : pièce jointe ou relevés. */
  private async realisations(series: string[]): Promise<Map<string, Realisation>> {
    if (!series.length) return new Map();
    const r = await this.g.db.q<Realisation>(
      `SELECT DISTINCT ON (o.data->>'seriesId') o.data->>'seriesId' AS serie, o.id, o.data->>'dueAt' AS echeance, v.le
       FROM grc_objects o CROSS JOIN LATERAL (SELECT ov.kind, ov.result, ov.proof_ref, ov.mesures, ov.created_at AS le
         FROM occurrence_validations ov WHERE ov.objet_id=o.id ORDER BY ov.seq DESC LIMIT 1) v
       WHERE o.kind='action' AND NOT o.archived AND o.data->>'seriesId'=ANY($1::text[]) AND o.data->>'dueAt' IS NOT NULL
         AND v.kind='validation' AND v.result='ok' AND (v.proof_ref<>'' OR v.mesures<>'[]'::jsonb)
       ORDER BY o.data->>'seriesId', o.data->>'dueAt' DESC`,
      [series],
    );
    return new Map(r.rows.map((x) => [x.serie, x]));
  }

  /** Première occurrence encore à valider de chaque série. */
  private async prochaines(series: string[]): Promise<Map<string, { id: string; le: string }>> {
    if (!series.length) return new Map();
    const r = await this.g.db.q<{ serie: string; id: string; echeance: string }>(
      `SELECT DISTINCT ON (o.data->>'seriesId') o.data->>'seriesId' AS serie, o.id, o.data->>'dueAt' AS echeance
       FROM grc_objects o
       WHERE o.kind='action' AND NOT o.archived AND o.data->>'seriesId'=ANY($1::text[]) AND o.data->>'dueAt' IS NOT NULL
         AND COALESCE((SELECT ov.kind FROM occurrence_validations ov WHERE ov.objet_id=o.id ORDER BY ov.seq DESC LIMIT 1),'')<>'validation'
       ORDER BY o.data->>'seriesId', o.data->>'dueAt'`,
      [series],
    );
    return new Map(r.rows.map((x) => [x.serie, { id: x.id, le: jourParis(new Date(x.echeance)) }]));
  }

  private async documentCite(smsi: string, requirementId: string): Promise<string> {
    return texte((await this.g.couverture.decisionsDda(smsi))[requirementId]?.docs).trim();
  }

  /** Action qui met l'exigence en œuvre, si la personne peut la lire : une action ouverte d'abord, sinon la dernière close. */
  private async derniereAction(portee: PorteeLecture, smsi: string, ref: string) {
    const politique = (await this.g.politiqueDe(smsi)).definition;
    const terminaux = politique.statuses.filter((s) => s.terminal).map((s) => s.id);
    const q = await portee.filtrerObjets(
      this.g.db.k
        .selectFrom('grc_objects')
        .select(['id', 'name as nom', 'data'])
        .where('kind', '=', 'action')
        .where('smsi_id', '=', smsi)
        .where('archived', '=', false)
        .where('id', 'in', (eb) =>
          eb
            .selectFrom('grc_links')
            .select('source_id')
            .where('smsi_id', '=', smsi)
            .where('type', '=', 'implements')
            .where('target_ref', '=', ref)
            .where('source_id', 'is not', null)
            .$castTo<{ source_id: string }>(),
        )
        .orderBy('created_at', 'desc')
        .limit(20),
    );
    const actions = (await q.execute()).map((a) => ({
      id: a.id,
      nom: a.nom,
      close: terminaux.includes(texte((a.data as Record<string, unknown>).status)),
    }));
    return actions.find((a) => !a.close) ?? actions[0] ?? null;
  }
}
