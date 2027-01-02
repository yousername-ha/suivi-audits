/* « Fiche d'une mesure » (ADR 0129) : ce qui fait vivre la mesure (tâches récurrentes, contrôles, indicateurs, actions), sa
   tenue sur douze mois, et ce qu'elle protège (exigences, risques, constats). Lecture seule, dans un seul périmètre.
   Porte de lecture (ADR 0083) : la mesure est lue par `Grc.object`, ses relations par `Grc.links` ou par le prédicat de la
   portée. Une tâche ou un contrôle illisible n'est pas compté, et la réponse le dit (`partiel`). */
import {
  codeEtNom,
  ETATS_MISE_EN_OEUVRE_MESURE,
  GRC_MODULES,
  issueOccurrence,
  issuesControle,
  jourParis,
  libelleUnite,
  PERIODICITES,
  periodiciteDe,
  SeriesData,
  tenueMesure,
  type ControleCompte,
  type FicheMesure,
  type GrcKind,
  type ResponsableRef,
} from '@suivi/shared';
import { PorteeLecture } from '../acces/portee.js';
import type { SessionUser } from '../auth.js';
import { HttpError } from '../http/errors.js';
import { metriquesSerie } from '../pilotage/metriques-taches.js';
import { nomAffiche } from './annuaires.js';
import type { Grc } from './core.js';

interface Ligne {
  id: string;
  kind: GrcKind;
  nom: string;
  data: Record<string, unknown>;
  registre_id: string | null;
}
interface Occurrence {
  id: string;
  serie: string;
  echeance: string;
  genre: 'validation' | 'reouverture' | null;
  resultat: 'ok' | 'ko' | 'na' | null;
  le: Date | null;
}
type Lien = Awaited<ReturnType<Grc['links']>>[number];
const texte = (v: unknown) => (typeof v === 'string' ? v : '');
const jourDe = (v: unknown) => texte(v).slice(0, 10);

const frequence = (r: SeriesData['recurrence']) =>
  PERIODICITES.find((p) => p.id === periodiciteDe(r))?.label ??
  `Tous les ${r.interval} ${libelleUnite(r.unit, r.interval)}`;

export class GrcFicheMesure {
  constructor(private readonly g: Grc) {}

  async lire(smsi: string, id: string, user: SessionUser): Promise<FicheMesure> {
    const mesure = await this.g.object(smsi, id, user);
    if (mesure.kind !== 'measure' || mesure.archived) throw new HttpError(404, 'Mesure introuvable.');
    const ref = 'object:' + id;
    const portee = PorteeLecture.pour(this.g, user);
    const aujourdhui = jourParis();
    const perimetre = (await this.g.listSmsis(user)).find((s) => s.id === smsi);
    const { comptes, taches, controles, series, partiel } = await this.suivi(portee, smsi, ref, aujourdhui);
    const liens = (await this.g.links(smsi, ref, user)).filter((l) => !l.other.archived);
    const exigences = await this.exigences(portee, smsi, id, liens, user);
    const ecriture = (await this.g.accesPerimetres([smsi], user, await this.g.isAdmin(user))).get(smsi)?.ecriture;
    return {
      id,
      nom: mesure.name,
      description: texte(mesure.data.description),
      perimetre: { id: smsi, nom: perimetre?.name ?? '' },
      porteur: await this.porteur(mesure.data),
      miseEnOeuvre: ETATS_MISE_EN_OEUVRE_MESURE.find((e) => e === mesure.data.implementationState) ?? '',
      tenue: tenueMesure(comptes, aujourdhui),
      taches,
      controles,
      indicateurs: await this.g.metriques.indicateursAlimentes(
        smsi,
        [...new Set(series.flatMap((s) => metriquesSerie(s)))],
        user,
      ),
      actions: await this.actions(portee, smsi, liens, aujourdhui),
      exigences: exigences.lignes,
      risques: await this.risques(portee, smsi, liens),
      constats: await this.constats(portee, smsi, liens),
      partiel: partiel || exigences.partiel,
      peut: {
        modifier: !!ecriture && user.rights.can(GRC_MODULES.measure, 'modifier'),
        planifier:
          !!ecriture &&
          user.rights.can(GRC_MODULES.task_series, 'modifier') &&
          (await portee.peutLireModule(GRC_MODULES.task_series)),
      },
    };
  }

  /** Tenue d'une mesure que la personne peut lire, sans le reste de sa fiche (« Trajectoire d'un risque », ADR 0130). */
  async tenue(portee: PorteeLecture, smsi: string, id: string) {
    const aujourdhui = jourParis();
    return tenueMesure((await this.suivi(portee, smsi, 'object:' + id, aujourdhui)).comptes, aujourdhui);
  }

  private async suivi(portee: PorteeLecture, smsi: string, ref: string, aujourdhui: string) {
    const { lus, partiel } = await this.controlesDe(portee, smsi, ref);
    const series = lus.filter((o) => o.kind === 'task_series');
    const fiches = lus.filter((o) => o.kind === 'control');
    const occurrences = await this.occurrences(series.map((s) => s.id));
    const realisations = await this.realisations(
      smsi,
      fiches.map((f) => f.id),
    );
    const comptes: ControleCompte[] = [];
    const taches = series.map((s) => {
      const { recurrence } = SeriesData.parse(s.data);
      const delai = recurrence.window?.closeDays ?? 0;
      let prochaine: FicheMesure['taches'][number]['prochaine'] = null;
      for (const o of occurrences.filter((x) => x.serie === s.id)) {
        const echeance = jourParis(new Date(o.echeance));
        const reponse =
          o.genre === 'validation' && o.resultat && o.le ? { resultat: o.resultat, le: jourParis(o.le) } : null;
        const compte = issueOccurrence({ echeance, delai, reponse }, aujourdhui);
        if (compte) comptes.push(compte);
        // Occurrences triées par échéance : la première sans réponse est la prochaine à faire.
        if (!reponse && !prochaine) prochaine = { id: o.id, le: echeance, enRetard: echeance < aujourdhui };
      }
      return { id: s.id, nom: s.nom, frequence: frequence(recurrence), active: recurrence.active, prochaine };
    });
    const controles = fiches.map((f) => {
      const echeance = jourDe(f.data.dueAt);
      const siennes = realisations.get(f.id) ?? [];
      const issues = issuesControle({ echeance, realisations: siennes }, aujourdhui);
      comptes.push(...issues);
      return {
        id: f.id,
        nom: f.nom,
        echeance,
        enRetard: issues.some((i) => i.issue === 'manquant'),
        resultat: texte(f.data.result),
      };
    });
    return { comptes, taches, controles, series, partiel };
  }

  /** Tâches récurrentes et contrôles qui citent la mesure, ou que relie un lien « met en œuvre » ou « démontre » : les mêmes que
      pour « Conformité prouvée ». Une simple relation ne compte pas. */
  private async controlesDe(portee: PorteeLecture, smsi: string, ref: string) {
    // Opérateurs jsonb de PostgreSQL : SQL paramétré (ADR 0062 § 5).
    const { rows } = await this.g.db.q<Ligne>(
      `SELECT o.id, o.kind, o.name AS nom, o.data, o.registre_id FROM grc_objects o
       WHERE o.smsi_id=$1 AND o.kind IN ('task_series','control') AND NOT o.archived
         AND (o.data->'refs' @> $2::jsonb OR EXISTS (SELECT 1 FROM grc_links l WHERE l.smsi_id=$1
           AND l.source_ref='object:'||o.id AND l.target_ref=$3 AND l.type IN ('implements','demonstrates')))
       ORDER BY o.name, o.id`,
      [smsi, JSON.stringify([ref]), ref],
    );
    const lisible = await portee.predicatObjet();
    const lus = rows.filter(lisible);
    return { lus, partiel: lus.length < rows.length };
  }

  private async occurrences(series: string[]): Promise<Occurrence[]> {
    if (!series.length) return [];
    return (
      await this.g.db.q<Occurrence>(
        `SELECT o.id, o.data->>'seriesId' AS serie, o.data->>'dueAt' AS echeance, v.kind AS genre, v.result AS resultat, v.created_at AS le
         FROM grc_objects o LEFT JOIN LATERAL (SELECT ov.kind, ov.result, ov.created_at FROM occurrence_validations ov
           WHERE ov.objet_id=o.id ORDER BY ov.seq DESC LIMIT 1) v ON true
         WHERE o.kind='action' AND NOT o.archived AND o.data->>'seriesId'=ANY($1::text[]) AND o.data->>'dueAt' IS NOT NULL
         ORDER BY o.data->>'dueAt', o.id`,
        [series],
      )
    ).rows;
  }

  /** Réalisations de chaque contrôle, avec l'échéance que portait la fiche au moment de la décision. */
  private async realisations(smsi: string, controles: string[]) {
    const out = new Map<string, { le: string; resultat: string; echeance: string }[]>();
    if (!controles.length) return out;
    const { rows } = await this.g.db.q<{ id: string; le: string; resultat: string; echeance: string | null }>(
      `SELECT substr(source_ref,8) AS id, to_char(performed_on,'YYYY-MM-DD') AS le, result AS resultat, snapshot->'data'->>'dueAt' AS echeance
       FROM pilotage_decisions WHERE smsi_id=$1 AND operation='control_execution' AND source_ref=ANY($2::text[])
       ORDER BY performed_on, created_at`,
      [smsi, controles.map((c) => 'object:' + c)],
    );
    for (const { id, le, resultat, echeance } of rows)
      out.set(id, [...(out.get(id) ?? []), { le, resultat, echeance: jourDe(echeance) }]);
    return out;
  }

  private async exigences(portee: PorteeLecture, smsi: string, id: string, liens: Lien[], user: SessionUser) {
    const parRef = new Map<string, { nom: string; couverte: boolean }>();
    for (const l of liens) {
      if (l.other.kind !== 'requirement') continue;
      const couverte = l.sens === 'sortant' && ['implements', 'demonstrates'].includes(l.type);
      parRef.set(l.other.ref, { nom: l.other.name, couverte: couverte || !!parRef.get(l.other.ref)?.couverte });
    }
    const etats = (await portee.peutLireModule('conformite'))
      ? await this.g.conformiteProuvee.avecEtSans(user, smsi, id, [...parRef.keys()])
      : null;
    const fw = [
      ...new Set([...parRef.keys()].filter((r) => r.startsWith('requirement:')).map((r) => r.split(':')[1]!)),
    ];
    const noms = new Map(
      fw.length
        ? (await this.g.db.k.selectFrom('lib_frameworks').select(['id', 'name']).where('id', 'in', fw).execute()).map(
            (f) => [f.id, f.name] as const,
          )
        : [],
    );
    const lignes = [...parRef].map(([ref, { nom, couverte }]): FicheMesure['exigences'][number] => {
      const publiee = ref.startsWith('requirement:');
      const [, origine, , ...reste] = ref.split(':');
      const e = etats?.get(ref);
      return {
        ref,
        ...(publiee ? codeEtNom(reste.join(':'), nom) : { code: '', nom }),
        referentiel: publiee ? (noms.get(origine!) ?? '') : 'Déclaration d’applicabilité',
        etat: e?.etat ?? null,
        sansElle: e?.sansElle ?? null,
        couverte,
      };
    });
    lignes.sort(
      (a, b) => Number(b.couverte) - Number(a.couverte) || a.code.localeCompare(b.code, 'fr', { numeric: true }),
    );
    return { lignes, partiel: [...(etats?.values() ?? [])].some((e) => e.partiel) };
  }

  async lignes(portee: PorteeLecture, smsi: string, ids: string[]): Promise<Ligne[]> {
    if (!ids.length) return [];
    const q = await portee.filtrerObjets(
      this.g.db.k
        .selectFrom('grc_objects')
        .select(['id', 'kind', 'name as nom', 'data', 'registre_id'])
        .where('smsi_id', '=', smsi)
        .where('archived', '=', false)
        .where('id', 'in', ids)
        .orderBy('name')
        .orderBy('id'),
    );
    return (await q.execute()) as unknown as Ligne[];
  }
  idsDe = (liens: Lien[], ...types: string[]) =>
    [...new Set(liens.filter((l) => types.includes(l.other.kind) && l.other.ref.startsWith('object:')))].map((l) =>
      l.other.ref.slice(7),
    );

  async actions(portee: PorteeLecture, smsi: string, liens: Lien[], aujourdhui: string) {
    const lues = (await this.lignes(portee, smsi, this.idsDe(liens, 'action'))).filter((a) => !a.data.seriesId);
    if (!lues.length) return [];
    const statuts = new Map((await this.g.politiqueDe(smsi)).definition.statuses.map((s) => [s.id, s]));
    return lues
      .map((a) => {
        const s = statuts.get(texte(a.data.status));
        const echeance = a.data.dueAt ? jourParis(new Date(texte(a.data.dueAt))) : '';
        const close = !!s?.terminal;
        return {
          id: a.id,
          nom: a.nom,
          echeance,
          etat: s?.label ?? '',
          close,
          enRetard: !close && !!echeance && echeance < aujourdhui,
        };
      })
      .sort((a, b) => Number(a.close) - Number(b.close) || (a.echeance || '9999').localeCompare(b.echeance || '9999'));
  }

  /** Risques reliés à la mesure, directement, par un traitement ou par un scénario opérationnel. Le niveau est celui de la
      dernière appréciation validée, sinon de la dernière : rien n'est recalculé. */
  private async risques(portee: PorteeLecture, smsi: string, liens: Lien[]): Promise<FicheMesure['risques']> {
    const intermediaires = this.idsDe(liens, 'treatment', 'operational_scenario').map((i) => 'object:' + i);
    const { rows } = await this.g.db.q<{ id: string; niveau: string | null }>(
      `SELECT r.id, (SELECT e.result->'residual'->>'label' FROM grc_risk_evaluations e WHERE e.risk_id=r.id
           ORDER BY (e.decision='approved') DESC, e.revision DESC LIMIT 1) AS niveau
       FROM grc_objects r WHERE r.smsi_id=$1 AND r.kind='risk' AND NOT r.archived AND (r.id=ANY($2::uuid[])
         OR r.data->>'scenarioRef'=ANY($3::text[])
         OR EXISTS (SELECT 1 FROM grc_links l WHERE l.smsi_id=$1 AND l.type='treats' AND l.target_ref='object:'||r.id AND l.source_ref=ANY($3::text[]))
         OR EXISTS (SELECT 1 FROM grc_objects t WHERE t.smsi_id=$1 AND t.kind='treatment' AND NOT t.archived
           AND 'object:'||t.id=ANY($3::text[]) AND t.data->'riskRefs' @> to_jsonb(ARRAY['object:'||r.id])))`,
      [smsi, this.idsDe(liens, 'risk'), intermediaires],
    );
    const niveaux = new Map(rows.map((r) => [r.id, r.niveau]));
    return (await this.lignes(portee, smsi, [...niveaux.keys()])).map((r) => ({
      id: r.id,
      code: texte(r.data.code),
      nom: r.nom,
      niveau: niveaux.get(r.id) ?? null,
    }));
  }

  private async constats(portee: PorteeLecture, smsi: string, liens: Lien[]) {
    return (await this.lignes(portee, smsi, this.idsDe(liens, 'nonconformity'))).map((c) => ({
      id: c.id,
      nom: c.nom,
      etat: texte(c.data.status) || 'open',
    }));
  }

  async porteur(data: Record<string, unknown>): Promise<string> {
    const r = data.responsable as ResponsableRef | null | undefined;
    const k = this.g.db.k;
    if (r?.type === 'groupe' || r?.type === 'fonction')
      return (
        (
          await k
            .selectFrom(r.type === 'groupe' ? 'groups' : 'fonctions')
            .select('name')
            .where('id', '=', r.id)
            .executeTakeFirst()
        )?.name ?? ''
      );
    const id = r?.id ?? texte(data.ownerId);
    if (!id) return '';
    return (
      (await k.selectFrom('users as u').select(nomAffiche.as('nom')).where('u.id', '=', id).executeTakeFirst())?.nom ??
      ''
    );
  }
}
