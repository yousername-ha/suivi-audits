/* « Trajectoire d'un risque » (ADR 0130) : les appréciations datées, le plan qui doit réduire le risque, et ce qui a changé
   depuis la dernière appréciation. Lecture seule, dans un seul périmètre ; aucun niveau n'est calculé ici (ADR 0023).
   Porte de lecture (ADR 0083) : le risque est lu par `Grc.object`, ses relations par `Grc.links`, leurs fiches par la portée. */
import {
  basculeDepuis,
  caseDeMatrice,
  ETATS_MISE_EN_OEUVRE_MESURE,
  etatAcceptation,
  GRC_MODULES,
  jourParis,
  remonteDepuisAcceptation,
  type AppreciationRisque,
  type ChangementRisque,
  type EtapeFiche,
  type MethodRating,
  type PositionRisque,
  type RiskData,
  type RiskMethod,
  type RiskRatings,
  type TrajectoireRisque,
} from '@suivi/shared';
import { PorteeLecture } from '../acces/portee.js';
import type { SessionUser } from '../auth.js';
import { HttpError } from '../http/errors.js';
import { nomAffiche } from './annuaires.js';
import type { Grc } from './core.js';

type Liens = Awaited<ReturnType<Grc['links']>>;
type Resultat = Partial<Record<'gross' | 'residual', { label?: string; acceptability?: string }>>;
const texte = (v: unknown) => (typeof v === 'string' ? v : '');
const enPlace = (etat: unknown) => ['', 'in_place'].includes(texte(etat));
/** Relations d'intermédiaires (traitements, scénario) relues pour trouver les mesures et les actions. */
const INTERMEDIAIRES_MAX = 50;

export class GrcTrajectoireRisque {
  constructor(private readonly g: Grc) {}

  async lire(smsi: string, id: string, user: SessionUser): Promise<TrajectoireRisque> {
    const risque = await this.g.object(smsi, id, user);
    if (risque.kind !== 'risk' || risque.archived) throw new HttpError(404, 'Risque introuvable.');
    const data = risque.data as RiskData;
    const aujourdhui = jourParis();
    const portee = PorteeLecture.pour(this.g, user);
    const { methode, appreciations } = await this.appreciations(id, data);
    const derniere = appreciations[0];
    const liens = (await this.g.links(smsi, 'object:' + id, user)).filter((l) => !l.other.archived);
    const plan = await this.plan(smsi, liens, user);
    const f = this.g.ficheMesure;
    const actions = await f.actions(portee, smsi, plan.liensActions, aujourdhui);
    const fichesMesures = await f.lignes(portee, smsi, plan.mesures);
    const mesures: TrajectoireRisque['mesures'] = [];
    for (const m of fichesMesures) {
      const { part, etat } = await f.tenue(portee, smsi, m.id);
      mesures.push({
        id: m.id,
        nom: m.nom,
        miseEnOeuvre: ETATS_MISE_EN_OEUVRE_MESURE.find((e) => e === m.data.implementationState) ?? '',
        tenue: { part, etat },
      });
    }
    const perimetre = (await this.g.listSmsis(user)).find((s) => s.id === smsi);
    const ecriture = !!(await this.g.accesPerimetres([smsi], user, await this.g.isAdmin(user))).get(smsi)?.ecriture;
    const administrer = ecriture && user.rights.can(GRC_MODULES.risk, 'administrer');
    return {
      id,
      code: texte(data.code),
      nom: risque.name,
      perimetre: { id: smsi, nom: perimetre?.name ?? '' },
      proprietaire: await f.porteur(risque.data),
      strategie: texte(data.strategy),
      revue: data.reviewAt ? { le: data.reviewAt, enRetard: data.reviewAt < aujourdhui } : null,
      methode,
      appreciations,
      changements: derniere ? await this.changements(smsi, derniere.le, actions, mesures) : [],
      traitements: (await f.lignes(portee, smsi, plan.traitements)).map((t) => ({
        id: t.id,
        nom: t.nom,
        effet: texte(t.data.expectedEffect),
      })),
      mesures,
      actions,
      acceptation: await this.acceptation(smsi, id, data, appreciations, methode?.definition ?? null, aujourdhui),
      tronque: plan.tronque,
      peut: {
        apprecier: ecriture && user.rights.can(GRC_MODULES.risk, 'modifier'),
        valider: administrer,
        decider: administrer && data.strategy === 'accept',
        traiter: ecriture && user.rights.can(GRC_MODULES.treatment, 'modifier'),
      },
    };
  }

  private async appreciations(id: string, data: RiskData) {
    const k = this.g.db.k;
    const lignes = await k
      .selectFrom('grc_risk_evaluations as e')
      .innerJoin('grc_method_versions as m', 'm.id', 'e.method_version_id')
      .leftJoin('users as u', 'u.id', 'e.user_id')
      .select(['e.id', 'e.revision', 'e.created_at', 'e.created_by', 'e.decision', 'e.rationale', 'e.ratings'])
      .select(['e.result', 'm.version', 'm.definition', nomAffiche.as('nom')])
      .where('e.risk_id', '=', id)
      .orderBy('e.revision', 'desc')
      .limit(200)
      .execute();
    const retenue = lignes.find((l) => l.decision === 'approved') ?? lignes[0];
    const affichee =
      retenue ??
      (await k
        .selectFrom('grc_method_versions')
        .select(['version', 'definition'])
        .where('method_id', '=', data.methodId)
        .where('version', '=', data.methodVersion)
        .executeTakeFirst());
    const definition = (affichee?.definition ?? null) as RiskMethod | null;
    return {
      methode: affichee && definition ? { nom: definition.name, version: affichee.version, definition } : null,
      appreciations: lignes.map((l): AppreciationRisque => {
        const cotes = l.ratings as RiskRatings;
        const resultat = l.result as Resultat;
        const position = (base: 'gross' | 'residual') =>
          this.position(l.definition as RiskMethod, definition, cotes[base], resultat[base]);
        return {
          id: l.id,
          revision: l.revision,
          le: new Date(l.created_at).toISOString(),
          par: l.nom ?? l.created_by,
          validee: l.decision === 'approved',
          motif: l.rationale,
          brut: position('gross'),
          residuel: position('residual'),
        };
      }),
    };
  }

  private position(
    origine: RiskMethod,
    affichee: RiskMethod | null,
    cote: MethodRating,
    resultat: Resultat['gross'],
  ): PositionRisque {
    const calcul = origine.calculation;
    const dimension = calcul.kind === 'matrix' ? origine.dimensions.find((d) => d.id === calcul.dimension) : undefined;
    const niveau = resultat?.label ?? '';
    return {
      niveau,
      acceptabilite: resultat?.acceptability ?? '',
      gravite: dimension?.levels.find((l) => l.id === cote.dimensions[dimension.id])?.label ?? '',
      vraisemblance: dimension ? (origine.likelihood.find((l) => l.id === cote.likelihood)?.label ?? '') : '',
      case: caseDeMatrice(affichee, cote, niveau),
    };
  }

  /** Ce qui est prévu contre le risque : relié au risque, à un de ses traitements, ou à son scénario opérationnel. */
  private async plan(smsi: string, liens: Liens, user: SessionUser) {
    const f = this.g.ficheMesure;
    const traitements = f.idsDe(liens, 'treatment');
    const intermediaires = [...traitements, ...f.idsDe(liens, 'operational_scenario')];
    const mesures = new Set(f.idsDe(liens, 'measure'));
    const liensActions = [...liens];
    for (const i of intermediaires.slice(0, INTERMEDIAIRES_MAX)) {
      const siens = (await this.g.links(smsi, 'object:' + i, user)).filter((l) => !l.other.archived);
      for (const m of f.idsDe(siens, 'measure')) mesures.add(m);
      liensActions.push(...siens);
    }
    return {
      traitements,
      mesures: [...mesures],
      liensActions,
      tronque: intermediaires.length > INTERMEDIAIRES_MAX,
    };
  }

  /** Actions closes ou rouvertes, mesures mises en place ou retirées depuis l'instant donné, d'après l'historique des fiches. */
  private async changements(
    smsi: string,
    depuis: string,
    actions: TrajectoireRisque['actions'],
    mesures: TrajectoireRisque['mesures'],
  ): Promise<ChangementRisque[]> {
    const ids = [...actions, ...mesures].map((o) => o.id);
    if (!ids.length) return [];
    const { rows } = await this.g.db.q<{ id: string; le: Date; statut: string | null; etat: string | null }>(
      `SELECT object_id AS id, created_at AS le, snapshot->'data'->>'status' AS statut,
         snapshot->'data'->>'implementationState' AS etat
       FROM grc_object_versions WHERE smsi_id=$1 AND object_id=ANY($2::uuid[]) ORDER BY version`,
      [smsi, ids],
    );
    const finales = new Set(
      (await this.g.politiqueDe(smsi)).definition.statuses.filter((s) => s.terminal).map((s) => s.id),
    );
    const bascule = (id: string, oui: (r: (typeof rows)[number]) => boolean) =>
      basculeDepuis(
        rows.filter((r) => r.id === id).map((r): EtapeFiche => ({ le: r.le.toISOString(), oui: oui(r) })),
        depuis,
      );
    const out: ChangementRisque[] = [];
    for (const a of actions) {
      const le = bascule(a.id, (r) => finales.has(texte(r.statut)));
      if (le)
        out.push({
          nature: 'action',
          id: a.id,
          nom: a.nom,
          le: jourParis(new Date(le)),
          quoi: a.close ? 'action_close' : 'action_rouverte',
        });
    }
    for (const m of mesures) {
      const le = bascule(m.id, (r) => enPlace(r.etat));
      if (le)
        out.push({
          nature: 'mesure',
          id: m.id,
          nom: m.nom,
          le: jourParis(new Date(le)),
          quoi: enPlace(m.miseEnOeuvre) ? 'mesure_en_place' : 'mesure_retiree',
        });
    }
    return out.sort((a, b) => b.le.localeCompare(a.le) || a.nom.localeCompare(b.nom, 'fr'));
  }

  private async acceptation(
    smsi: string,
    id: string,
    data: RiskData,
    appreciations: readonly AppreciationRisque[],
    methode: RiskMethod | null,
    aujourdhui: string,
  ): Promise<TrajectoireRisque['acceptation']> {
    const d = (
      await this.g.db.q<{ result: string; until: string | null; le: string; cree: Date; par: string }>(
        `SELECT d.result, d.terms->>'until' AS until, to_char(d.performed_on,'YYYY-MM-DD') AS le, d.created_at AS cree,
           coalesce(nullif(u.display_name,''), d.created_by) AS par
         FROM pilotage_decisions d LEFT JOIN users u ON u.username=d.created_by
         WHERE d.smsi_id=$1 AND d.source_ref=$2 AND d.operation='risk_acceptance'
         ORDER BY d.created_at DESC, d.id DESC LIMIT 1`,
        [smsi, 'object:' + id],
      )
    ).rows[0];
    const etat = etatAcceptation(texte(data.strategy), d ?? null, aujourdhui);
    return {
      etat,
      le: d?.le ?? '',
      par: d?.par ?? '',
      jusquau: d?.until ?? '',
      remonte:
        etat === 'acceptee' &&
        !!d &&
        remonteDepuisAcceptation(
          appreciations,
          d.cree.toISOString(),
          (methode?.levels ?? []).map((l) => l.label),
        ),
    };
  }
}
