import crypto from 'node:crypto';
import {
  GRC_MODULES,
  REGISTRE_KINDS,
  registreKindOf,
  ContributionAction,
  GrcObjectBody,
  GrcRef,
  grcReferences,
  TaskData,
  SeriesData,
  RiskData,
  PILOTAGE_SCHEMAS,
  GRC_LABELS,
  cibleAutorisee,
  referencesTypees,
  RISK_REF_KINDS,
  relationAutorisee,
  RELATIONS,
  StudyConfiguration,
  effectivePermissions,
  MESSAGES_REFUS,
  MESSAGES_REFUS_TYPE,
  refusRattachement,
  refusType,
  type TypePerimetre,
  type NoeudPerimetre,
  type Permission,
  type GrcKind,
  type GrcObject,
  type ResponsableRef,
  type SmsiUpdate,
  type Action,
  type CfgRef,
  type Module,
  type RiskMethod,
  estTypeRepere,
} from '@suivi/shared';
import { isObject, type JsonObject } from '@suivi/shared/legacy';
import type { SessionUser } from '../auth.js';
import { sql } from 'kysely';
import { surConnexion, type Client, type Db, type Kdb } from '../db/db.js';
import type { LegacyStore } from '../legacy/store.js';
import type { BusinessPolicies } from '../business-policy.js';
import type { Modules } from '../modules.js';
import { HttpError } from '../http/errors.js';
import { loadGrants } from '../rights.js';
import { REFUS_SANS_MATRICE, methodeSansMatrice, validDate } from '@suivi/shared';
import { GrcFrameworks } from './frameworks.js';
import { GrcLibrary } from './library.js';
import { GrcCopiesReferentiels } from './copies-referentiels.js';
import { GrcKitIa } from './kit-ia.js';
import { GrcEvaluationsExigences } from './evaluations-exigences.js';
import { GrcPlanEcarts } from './plan-ecarts.js';
import { GrcCouverture } from './couverture.js';
import type { NotificationsMetier } from '../notifications-metier.js';
import { GrcSuppliers } from './suppliers.js';
import { GrcRaciFournisseurs } from './raci-fournisseurs.js';
import { GrcLogosFournisseurs } from './logos-fournisseurs.js';
import { GrcContactsFournisseurs } from './contacts-fournisseurs.js';
import { GrcRaciDecisions } from './raci-decisions.js';
import { GrcRisks } from './risks.js';
import { GrcStudyConfig } from './study-config.js';
import { LegacyTasks } from './legacy-tasks.js';
import { GrcRegistres } from './registres.js';
import { GrcMonTravail } from './mon-travail.js';
import { GrcConformiteProuvee } from './conformite-prouvee.js';
import { GrcFicheMesure } from './fiche-mesure.js';
import { GrcTrajectoireRisque } from './trajectoire-risque.js';
import { GrcContributions } from './contributions.js';
import { GrcParcours } from './parcours.js';
import { GrcValidations } from './validations.js';
import { metriquesSerie, MetriquesTaches } from '../pilotage/metriques-taches.js';
import { GrcAnnuaires } from './annuaires.js';
import { GrcTasks } from './tasks.js';
export const DEFAULT_SMSI = '00000000-0000-4000-8000-000000000001';
/** Champs de liaison typés des risques (sauf l'appartenance à l'étude, trop large pour un lien) : une fiche citée par l'un
    d'eux affiche ce lien dans l'autre sens (mesure ou exigence → traitement, risque → traitement…). */
const CHAMPS_LIES = [
  ...new Set(
    Object.values(RISK_REF_KINDS)
      .flatMap((champs) => Object.keys(champs ?? {}))
      .filter((c) => c !== 'studyRef'),
  ),
];
/** Fiche de l'outil de suivi propre au périmètre commun. Les fournisseurs (`legacy:suppliers:`) sont à l'échelle de
    l'organisation (ADR 0032) : ils se relient depuis n'importe quel périmètre. */
const ficheHistorique = (ref: string) => ref.startsWith('legacy:') && !ref.startsWith('legacy:suppliers:');
/** Droits qui rendent un compte éligible comme responsable d'une fiche du pilotage. */
const LECTURE_PILOTAGE: Permission[] = [
  'pilotage:lire',
  'ecarts:lire',
  'audit:lire',
  'plan_audit:lire',
  'conformite:lire',
];
/** Ligne d'objet lue en SQL (projection à une date passée de risks.ts, ADR 0062 §5), avant conversion en GrcObject. */
/** Référentiel effectif d'un périmètre (ADR 0082). `version` : édition de la bibliothèque dont la copie est issue, celle des
    références d'exigences ; `detenteurId` : périmètre qui porte la copie (lui-même ou un ancêtre) ; `versionCopie` :
    version courante de cette copie ; `suivi` : actif et appliqué, donc suivi en conformité. */
export interface ReferentielEffectifPerimetre {
  frameworkId: string;
  version: number;
  enabled: boolean;
  /** Périmètre qui porte la ligne retenue pour l'activation (le périmètre lui-même ou un ancêtre). */
  origineId: string;
  statut: 'preparation' | 'applique';
  suivi: boolean;
  detenteurId: string;
  versionCopie: number;
}
export type ObjectRow = Omit<GrcObject, 'createdAt' | 'updatedAt'> & { createdAt: Date; updatedAt: Date };
export const objectDto = (r: ObjectRow): GrcObject => ({
  ...r,
  createdAt: r.createdAt.toISOString(),
  updatedAt: r.updatedAt.toISOString(),
});
/** Colonnes d'un objet et leurs alias (sélection et RETURNING). */
export const COLONNES_OBJET = [
  'id',
  'smsi_id as smsiId',
  'kind',
  'name',
  'data',
  'version',
  'archived',
  'legacy_key as legacyKey',
  'legacy_id as legacyId',
  'registre_id as registreId',
  'repere',
  'created_by as createdBy',
  'updated_by as updatedBy',
  'created_at as createdAt',
  'updated_at as updatedAt',
] as const;
export const objets = (k: Kdb) => k.selectFrom('grc_objects').select(COLONNES_OBJET);
/** Ligne Kysely vers GrcObject. Le type et les données ne sont écrits que par insert() et write(), après validation
    (GrcObjectBody, normalize) : ils sont relus tels quels, comme le faisait le SQL d'origine. */
export const versObjet = (r: Omit<ObjectRow, 'kind' | 'data'> & { kind: string; data: unknown }): GrcObject =>
  objectDto({ ...r, kind: r.kind as GrcKind, data: r.data as Record<string, unknown> });
export const stable = (v: unknown): unknown =>
  Array.isArray(v)
    ? v.map(stable)
    : isObject(v)
      ? Object.fromEntries(
          Object.keys(v)
            .sort()
            .map((k) => [k, stable(v[k])]),
        )
      : v;
export const hash = (v: unknown) =>
  crypto
    .createHash('sha256')
    .update(JSON.stringify(stable(v)))
    .digest('hex');
export interface GrcSmsi {
  id: string;
  name: string;
  scope: string;
  nature: string;
  parentId: string | null;
  entityKind: TypePerimetre;
  /** Fiche du registre des fournisseurs reliée (périmètre de type fournisseur seulement). */
  supplierId: string | null;
  inheritFrameworks: boolean;
  visibility: 'instance' | 'restricted';
  timezone: string;
  businessVersion: number;
  riskMethodId: string | null;
  riskMethodVersion: number | null;
  version: number;
  createdBy: string;
}
const COLONNES_SMSI = [
  's.id',
  's.name',
  's.scope',
  's.nature',
  's.parent_id as parentId',
  's.entity_kind as entityKind',
  's.supplier_id as supplierId',
  's.inherit_frameworks as inheritFrameworks',
  's.visibility',
  's.timezone',
  's.business_version as businessVersion',
  's.risk_method_id as riskMethodId',
  's.risk_method_version as riskMethodVersion',
  's.version',
  's.created_by as createdBy',
] as const;
/** Version de la politique métier publiée (configuration courante), en sous-requête. */
const versionPolitique = (k: Kdb) =>
  k.selectFrom('business_policy_configuration').select('version').where('id', '=', 1);
/** Compte actif : ni désactivé ni expiré (alias « u » de la table users ; fragment constant, sans valeur). */
/** Accès d'un compte à un périmètre, parents compris (pyramide, ADR 0092, migration 060) : null sans accès, false en
    lecture seule, true en écriture. `smsi` et `user` sont une référence de colonne (sql.ref) ou une valeur. */
const accesPerimetre = (smsi: unknown, user: unknown) => sql<boolean | null>`grc_acces_perimetre(${smsi}, ${user})`;
/** Périmètre visible du compte : accès par rattachement au périmètre ou à un ancêtre (pyramide, ADR 0092), sans exception pour le périmètre commun (ADR 0095). */
const smsiVisible = (smsi: unknown, user: unknown) => sql<boolean>`grc_smsi_visible(${smsi}, ${user})`;
const actif = sql<boolean>`(NOT u.disabled AND (u.expires_at IS NULL OR u.expires_at > now()))`;
/** Résolution des épinglages d'une méthode de risque sur le catalogue de configuration (ADR 0038), branchée par services.ts. */
export interface MethodBindingsResolver {
  resolveMethod(
    smsi: string,
    method: RiskMethod,
    c?: Client,
    already?: CfgRef[],
  ): Promise<{ definition: RiskMethod; refs: CfgRef[] }>;
  pinnedRefs(method: RiskMethod | undefined): CfgRef[];
  checkAnalysisPin(
    smsi: string,
    ref: CfgRef,
    kind: 'scale' | 'matrix' | 'mapping',
    family: 'ebios_rm' | 'iso27005' | 'mehari' | 'custom',
    already: CfgRef | null,
    c: Client,
  ): Promise<void>;
  recordUsage(
    c: Client,
    user: { username: string },
    consumer: { kind: 'method_version' | 'analysis'; id: string; version: number },
    refs: CfgRef[],
  ): Promise<void>;
}
/** Éléments du catalogue épinglés par une étude (champ facultatif `configuration`) : matrice de pertinence et correspondance
    impact → gravité. */
const studyPins = (data: Record<string, unknown>): { ref: CfgRef; kind: 'matrix' | 'mapping' | 'scale' }[] => {
  const c = StudyConfiguration.safeParse(data.configuration);
  if (!c.success) return [];
  return [
    ...(c.data.relevanceMatrix ? [{ ref: c.data.relevanceMatrix, kind: 'matrix' as const }] : []),
    ...(c.data.severityMapping ? [{ ref: c.data.severityMapping, kind: 'mapping' as const }] : []),
    ...(c.data.likelihoodScale ? [{ ref: c.data.likelihoodScale, kind: 'scale' as const }] : []),
    ...(c.data.scenarioSeverityScale ? [{ ref: c.data.scenarioSeverityScale, kind: 'scale' as const }] : []),
  ];
};
export class Grc {
  methodBindings?: MethodBindingsResolver;
  /** Diffusion des notifications selon les réglages par groupe, rôle et utilisateur (ADR 0058). */
  notificationsMetier?: NotificationsMetier;
  readonly legacyTasks: LegacyTasks;
  readonly frameworks: GrcFrameworks;
  readonly library: GrcLibrary;
  readonly copies: GrcCopiesReferentiels;
  readonly kitIa: GrcKitIa;
  readonly couverture: GrcCouverture;
  readonly planEcarts: GrcPlanEcarts;
  readonly evaluations: GrcEvaluationsExigences;
  readonly suppliers: GrcSuppliers;
  /** Matrice RACI des fournisseurs (ADR 0113). */
  readonly raciFournisseurs: GrcRaciFournisseurs;
  /** Logo des fournisseurs (ADR 0119). */
  readonly logosFournisseurs: GrcLogosFournisseurs;
  /** Contacts des fournisseurs (ADR 0120). */
  readonly contactsFournisseurs: GrcContactsFournisseurs;
  /** Matrice « Qui décide quoi » des rôles et responsabilités, une par périmètre (ADR 0115). */
  readonly raciDecisions: GrcRaciDecisions;
  readonly risks: GrcRisks;
  readonly studyConfig: GrcStudyConfig;
  readonly tasks: GrcTasks;
  readonly registres: GrcRegistres;
  readonly validations: GrcValidations;
  readonly metriques: MetriquesTaches;
  readonly contributions: GrcContributions;
  /** « Mon travail » (ADR 0125). */
  readonly monTravail: GrcMonTravail;
  /** Déclaré, couvert, prouvé : exigences par périmètre (ADR 0128). */
  readonly conformiteProuvee: GrcConformiteProuvee;
  readonly ficheMesure: GrcFicheMesure;
  readonly trajectoireRisque: GrcTrajectoireRisque;
  readonly parcours: GrcParcours;
  readonly annuaires: GrcAnnuaires;
  constructor(
    readonly db: Db,
    readonly legacy: LegacyStore,
    readonly business: BusinessPolicies,
    readonly modules: Modules,
  ) {
    this.legacyTasks = new LegacyTasks(this);
    this.frameworks = new GrcFrameworks(this);
    this.library = new GrcLibrary(this);
    this.copies = new GrcCopiesReferentiels(this);
    this.kitIa = new GrcKitIa(this);
    this.couverture = new GrcCouverture(this);
    this.planEcarts = new GrcPlanEcarts(this);
    this.evaluations = new GrcEvaluationsExigences(this);
    this.suppliers = new GrcSuppliers(this);
    this.raciFournisseurs = new GrcRaciFournisseurs(this);
    this.logosFournisseurs = new GrcLogosFournisseurs(this);
    this.contactsFournisseurs = new GrcContactsFournisseurs(this);
    this.raciDecisions = new GrcRaciDecisions(this);
    this.risks = new GrcRisks(this);
    this.studyConfig = new GrcStudyConfig(this);
    this.tasks = new GrcTasks(this);
    this.registres = new GrcRegistres(this);
    this.validations = new GrcValidations(this);
    this.metriques = new MetriquesTaches(this);
    this.contributions = new GrcContributions(this);
    this.monTravail = new GrcMonTravail(this);
    this.conformiteProuvee = new GrcConformiteProuvee(this);
    this.ficheMesure = new GrcFicheMesure(this);
    this.trajectoireRisque = new GrcTrajectoireRisque(this);
    this.parcours = new GrcParcours(this);
    this.annuaires = new GrcAnnuaires(this);
  }
  async isAdmin(user: SessionUser, c?: Client) {
    return (await loadGrants(c ?? this.db.pool, user.id)).some(
      (g) => g.roleId === 'administrateur' && (g.modules == null || g.modules.includes('administration')),
    );
  }
  async initialize() {
    const k = this.db.k;
    await k
      .insertInto('grc_smsis')
      .values({
        id: DEFAULT_SMSI,
        name: 'Pilotage de l’organisation',
        scope: 'Données historiques et nouvelles relations communes',
        visibility: 'instance',
        business_version: versionPolitique(k),
        created_by: 'système',
      })
      .onConflict((oc) => oc.doNothing())
      .execute();
    // Registres « Pilotage commun » (ADR 0043) : accueillent les éléments du périmètre commun, historiques compris.
    await this.db.tx(async (c) => {
      for (const kind of REGISTRE_KINDS) await this.registres.defautPour(c, DEFAULT_SMSI, kind);
    });
  }
  async permission(user: SessionUser, module: Module, action: Action) {
    await this.modules.assert(module);
    if (!user.rights.can(module, action)) throw new HttpError(403, 'Droit requis : ' + module + ':' + action);
  }
  async access(id: string, user: SessionUser, write = false, c?: Client): Promise<GrcSmsi> {
    // Accès au périmètre (ADR 0092, qui amende l'ADR 0039) : un compte rattaché à un périmètre l'ouvre avec ses
    // descendants, pas son parent ; un compte sans rattachement n'ouvre rien (ADR 0095). Calcul en base.
    let q = (c ? surConnexion(c) : this.db.k)
      .selectFrom('grc_smsis as s')
      .select([
        ...COLONNES_SMSI,
        accesPerimetre(sql.ref('s.id'), user.id).as('acces'),
        smsiVisible(sql.ref('s.id'), user.id).as('visible'),
      ])
      .where('s.id', '=', id);
    // Dans une transaction, le périmètre est verrouillé en partage jusqu'à sa fin.
    if (c) q = q.forShare('s');
    const r = await q.executeTakeFirst();
    const admin = await this.isAdmin(user, c);
    // Pyramide (ADR 0092) : l'accès à un périmètre vaut pour ses descendants ; null = aucun accès, true = écriture.
    // Sans rattachement au périmètre ou à un ancêtre, un compte ne voit rien, pas même le périmètre commun (ADR 0095).
    if (!r || (!r.visible && !admin)) throw new HttpError(404, 'Périmètre introuvable ou non accessible.');
    // Écriture : un accès en écriture sur le périmètre ou un ancêtre (ADR 0095).
    if (write && r.acces !== true && !admin)
      throw new HttpError(403, 'Votre accès à ce périmètre est en lecture seule.');
    return {
      id: r.id,
      name: r.name,
      scope: r.scope,
      nature: r.nature,
      parentId: r.parentId,
      entityKind: r.entityKind,
      supplierId: r.supplierId,
      inheritFrameworks: r.inheritFrameworks,
      visibility: r.visibility,
      timezone: r.timezone,
      businessVersion: r.businessVersion,
      riskMethodId: r.riskMethodId,
      riskMethodVersion: r.riskMethodVersion,
      version: r.version,
      createdBy: r.createdBy,
    };
  }
  /** Accès du compte à plusieurs périmètres en une requête, même règle qu'`access()` (sans verrou, sans exception) :
      `lecture` vaut ce que `access(id, user)` accepterait, `ecriture` ce que `access(id, user, true)` accepterait. Un
      périmètre inexistant est absent de la table rendue (`access()` le refuse aussi, administrateur compris). */
  async accesPerimetres(
    ids: readonly string[],
    user: SessionUser,
    admin: boolean,
    c?: Client,
  ): Promise<Map<string, { lecture: boolean; ecriture: boolean }>> {
    const out = new Map<string, { lecture: boolean; ecriture: boolean }>();
    if (!ids.length) return out;
    const r = await (c ? surConnexion(c) : this.db.k)
      .selectFrom('grc_smsis as s')
      .select([
        's.id',
        accesPerimetre(sql.ref('s.id'), user.id).as('acces'),
        smsiVisible(sql.ref('s.id'), user.id).as('visible'),
      ])
      .where('s.id', 'in', [...new Set(ids)])
      .execute();
    for (const p of r) {
      const lecture = admin || !!p.visible;
      out.set(p.id, { lecture, ecriture: lecture && (admin || p.acces === true) });
    }
    return out;
  }
  async visible(user: SessionUser, scope: string, module?: Module) {
    try {
      if (module && !user.rights.can(module, 'lire')) return false;
      await this.access(scope, user);
      return true;
    } catch {
      return false;
    }
  }
  async listSmsis(user: SessionUser) {
    const admin = await this.isAdmin(user);
    return this.db.k
      .selectFrom('grc_smsis as s')
      .select(COLONNES_SMSI)
      .where((eb) => eb.or([sql<boolean>`${admin}`, eb(smsiVisible(sql.ref('s.id'), user.id), '=', true)]))
      .orderBy(sql`s.visibility = 'instance'`, 'desc')
      .orderBy('s.name')
      .orderBy('s.id')
      .execute();
  }
  async createSmsi(
    input: {
      name: string;
      scope: string;
      nature: string;
      timezone: string;
      parentId?: string | null;
      entityKind?: TypePerimetre;
      supplierId?: string | null;
      inheritFrameworks?: boolean;
    },
    user: SessionUser,
    ip: string,
  ) {
    await this.permission(user, 'pilotage', 'administrer');
    return this.db.tx(async (c, k) => {
      const parentId = input.parentId ?? null,
        entityKind = input.entityKind ?? 'organisation',
        supplierId = input.supplierId ?? null;
      if (parentId) await this.verifierParent('', parentId, user, c);
      await this.verifierType('', entityKind, parentId, c);
      if (supplierId) await this.verifierFiche('', supplierId, entityKind, user, c);
      const row = await k
        .insertInto('grc_smsis')
        .values({
          name: input.name,
          scope: input.scope,
          nature: input.nature,
          timezone: input.timezone,
          parent_id: parentId,
          entity_kind: entityKind,
          supplier_id: supplierId,
          inherit_frameworks: parentId ? (input.inheritFrameworks ?? false) : false,
          business_version: versionPolitique(k),
          created_by: user.username,
        })
        .returning('id')
        .executeTakeFirstOrThrow();
      await k.insertInto('grc_members').values({ smsi_id: row.id, user_id: user.id, can_write: true }).execute();
      await this.db.audit(user, ip, 'grc.smsi.created', row.id, { parentId }, c);
      await this.notify(c, row.id, 1, row.id, 'pilotage', user.username);
      return this.access(row.id, user, true, c);
    }, user.username);
  }
  /** Contrôle d'un rattachement : parent connu, accessible en écriture, sans boucle ni profondeur excessive. */
  private async verifierParent(id: string, parentId: string, user: SessionUser, c: Client) {
    // L'accès est contrôlé avant tout le reste : un parent inaccessible reçoit la même réponse qu'un parent inconnu.
    await this.access(parentId, user, true, c).catch((e: unknown) => {
      if (e instanceof HttpError && e.status === 404) throw new HttpError(422, MESSAGES_REFUS.inconnu);
      throw e;
    });
    const noeuds: NoeudPerimetre[] = await surConnexion(c)
      .selectFrom('grc_smsis')
      .select(['id', 'parent_id as parentId', 'inherit_frameworks as inheritFrameworks'])
      .execute();
    const refus = refusRattachement(noeuds, id, parentId);
    if (refus) throw new HttpError(422, MESSAGES_REFUS[refus]);
  }
  /** Règle de type (amendement de l'ADR 0039) : sous un fournisseur, seulement des fournisseurs. */
  private async verifierType(id: string, type: TypePerimetre, parentId: string | null, c: Client) {
    const noeuds = await surConnexion(c)
      .selectFrom('grc_smsis')
      .select(['id', 'parent_id as parentId', 'entity_kind as type'])
      .execute();
    const refus = refusType(noeuds, id, type, parentId);
    if (refus) throw new HttpError(422, MESSAGES_REFUS_TYPE[refus]);
  }
  /** Fiche du registre reliée à un périmètre fournisseur : droit de lire les fournisseurs, fiche présente dans le registre
      et reliée à aucun autre périmètre (dont le nom n'est pas révélé : il peut être restreint). */
  private async verifierFiche(id: string, supplierId: string, type: TypePerimetre, user: SessionUser, c: Client) {
    if (type !== 'fournisseur')
      throw new HttpError(
        422,
        'Seul un périmètre de type fournisseur se relie à une fiche du registre des fournisseurs.',
      );
    await this.permission(user, 'fournisseurs', 'lire');
    const etat = await this.legacy.recompose(c);
    const fiches = Array.isArray(etat?.data.suppliers) ? etat.data.suppliers : [];
    if (!fiches.some((f) => isObject(f) && f.id === supplierId))
      throw new HttpError(422, 'Fournisseur absent du registre.');
    let autre = surConnexion(c).selectFrom('grc_smsis').select('id').where('supplier_id', '=', supplierId);
    if (id) autre = autre.where('id', '<>', id);
    if (await autre.executeTakeFirst())
      throw new HttpError(409, 'Cette fiche fournisseur est déjà reliée à un autre périmètre.');
  }
  /** Verrou exclusif de la ligne du périmètre, jusqu'à la fin de la transaction. */
  private async verrouillerPerimetre(c: Client, id: string) {
    await surConnexion(c).selectFrom('grc_smsis').select('id').where('id', '=', id).forUpdate().execute();
  }
  /** Référentiels effectifs d'un périmètre : les siens et ceux hérités (chaîne d'héritage explicite), le plus proche
      l'emporte pour l'activation. Le contenu et le statut viennent de la copie la plus proche (ADR 0082) : celle du
      périmètre, ou celle de l'ancêtre dont il hérite ; une ligne de surcharge sans copie ne règle que l'activation. Une
      surcharge sans copie au-dessus d'elle (ancêtre détaché) n'est pas effective. `suivi` : actif et appliqué, donc
      compté dans la conformité. */
  async effectiveFrameworks(smsi: string, c?: Client): Promise<ReferentielEffectifPerimetre[]> {
    // Remontée de la chaîne d'héritage (64 niveaux au plus), du plus proche au plus lointain.
    const lignes = await (c ? surConnexion(c) : this.db.k)
      .withRecursive('chaine(id, parent_id, inherit, profondeur)', (db) =>
        db
          .selectFrom('grc_smsis')
          .select(['id', 'parent_id', 'inherit_frameworks as inherit', sql<number>`0`.as('profondeur')])
          .where('id', '=', smsi)
          .unionAll(
            db
              .selectFrom('chaine as c')
              .innerJoin('grc_smsis as p', 'p.id', 'c.parent_id')
              .select([
                'p.id',
                'p.parent_id',
                'p.inherit_frameworks as inherit',
                sql<number>`c.profondeur + 1`.as('profondeur'),
              ])
              .where('c.inherit', '=', true)
              .where('c.profondeur', '<', 64),
          ),
      )
      .selectFrom('chaine as ch')
      .innerJoin('grc_scope_frameworks as s', 's.smsi_id', 'ch.id')
      .select([
        's.framework_id as frameworkId',
        's.version',
        's.enabled',
        's.status',
        's.copy_version as copyVersion',
        'ch.id as origineId',
      ])
      .orderBy('ch.profondeur')
      .orderBy('s.framework_id')
      .execute();
    const retenus = new Map<string, ReferentielEffectifPerimetre & { complet: boolean }>();
    for (const l of lignes) {
      let r = retenus.get(l.frameworkId);
      if (!r) {
        r = {
          frameworkId: l.frameworkId,
          version: l.version,
          enabled: l.enabled,
          origineId: l.origineId,
          statut: 'preparation',
          suivi: false,
          detenteurId: '',
          versionCopie: 0,
          complet: false,
        };
        retenus.set(l.frameworkId, r);
      }
      if (r.complet || l.copyVersion === null) continue;
      r.complet = true;
      r.version = l.version;
      r.detenteurId = l.origineId;
      r.versionCopie = l.copyVersion;
      r.statut = l.status === 'applique' ? 'applique' : 'preparation';
      r.suivi = r.enabled && r.statut === 'applique';
    }
    return [...retenus.values()].filter((r) => r.complet).map(({ complet: _, ...r }) => r);
  }
  /** Périmètres qui héritent (directement ou non) des référentiels de `smsi` : à recalculer quand ils changent. */
  async heritiers(smsi: string, c?: Client): Promise<string[]> {
    const rows = await (c ? surConnexion(c) : this.db.k)
      .withRecursive('d(id, profondeur)', (db) =>
        db
          .selectFrom('grc_smsis')
          .select(['id', sql<number>`1`.as('profondeur')])
          .where('parent_id', '=', smsi)
          .where('inherit_frameworks', '=', true)
          .union(
            db
              .selectFrom('grc_smsis as s')
              .innerJoin('d', 's.parent_id', 'd.id')
              .select(['s.id', sql<number>`d.profondeur + 1`.as('profondeur')])
              .where('s.inherit_frameworks', '=', true)
              .where('d.profondeur', '<', 64),
          ),
      )
      .selectFrom('d')
      .select('id')
      .distinct()
      .execute();
    return rows.map((r) => r.id);
  }
  /** Modifie le nom, le texte, le fuseau, la place dans l'arbre, le type et la fiche fournisseur reliée d'un périmètre
      (version attendue ; membres et rattachements de référentiels inchangés). La nature absente reste inchangée. */
  async updateSmsi(id: string, input: SmsiUpdate, expected: number, user: SessionUser, ip: string) {
    await this.permission(user, 'pilotage', 'administrer');
    await this.access(id, user, true);
    // Renommer aussi les copies de référentiels : c'est modifier ces copies (droit de la conformité).
    if (input.renommerCopies) await this.permission(user, 'conformite', 'modifier');
    return this.db.tx(async (c) => {
      await this.verrouillerPerimetre(c, id);
      const current = await this.access(id, user, true, c);
      if (current.version !== expected)
        throw new HttpError(412, 'Le périmètre a changé : rechargez-le avant de le modifier.');
      const parentId = input.parentId === undefined ? current.parentId : input.parentId;
      const entityKind = input.entityKind ?? current.entityKind;
      const inheritFrameworks = parentId ? (input.inheritFrameworks ?? current.inheritFrameworks) : false;
      const nature = input.nature ?? current.nature;
      // Fiche absente de la requête : conservée, sauf si le périmètre devient une organisation (elle est alors déliée).
      const supplierId =
        input.supplierId !== undefined ? input.supplierId : entityKind === 'fournisseur' ? current.supplierId : null;
      if (parentId !== current.parentId && parentId) await this.verifierParent(id, parentId, user, c);
      if (parentId !== current.parentId || entityKind !== current.entityKind)
        await this.verifierType(id, entityKind, parentId, c);
      if (supplierId && (supplierId !== current.supplierId || entityKind !== 'fournisseur'))
        await this.verifierFiche(id, supplierId, entityKind, user, c);
      await surConnexion(c)
        .updateTable('grc_smsis')
        .set((eb) => ({
          name: input.name,
          scope: input.scope,
          nature,
          timezone: input.timezone,
          parent_id: parentId,
          entity_kind: entityKind,
          supplier_id: supplierId,
          inherit_frameworks: inheritFrameworks,
          version: eb('version', '+', 1),
          updated_at: sql<Date>`now()`,
        }))
        .where('id', '=', id)
        .execute();
      const changed: string[] = (['name', 'scope', 'timezone'] as const).filter((k) => current[k] !== input[k]);
      if (nature !== current.nature) changed.push('nature');
      if (parentId !== current.parentId) changed.push('parentId');
      if (entityKind !== current.entityKind) changed.push('entityKind');
      if (supplierId !== current.supplierId) changed.push('supplierId');
      if (inheritFrameworks !== current.inheritFrameworks) changed.push('inheritFrameworks');
      // Sur demande : copies « (PRIVE - <ancien nom>) » renommées avec le nouveau nom (ADR 0082).
      const copiesRenommees =
        input.renommerCopies && current.name !== input.name
          ? await this.copies.renommerPourPerimetre(c, id, current.name, input.name, user, ip)
          : 0;
      await this.db.audit(
        user,
        ip,
        'grc.smsi.updated',
        id,
        {
          changed,
          previousName: current.name,
          previousNature: current.nature,
          previousParentId: current.parentId,
          copiesRenommees,
        },
        c,
      );
      await this.notify(c, id, current.version + 1, id, 'pilotage', user.username);
      return this.access(id, user, false, c);
    }, user.username);
  }
  async members(id: string, user: SessionUser) {
    await this.permission(user, 'pilotage', 'administrer');
    await this.access(id, user, true);
    // Membres directs, puis comptes qui tiennent leur accès d'un périmètre parent (pyramide, ADR 0092) : ces derniers ne se
    // révoquent pas ici, et le nom du parent n'est pas donné (il peut ne pas être accessible à qui gère ce périmètre).
    const directs = await this.db.k
      .selectFrom('grc_members as m')
      .innerJoin('users as u', 'u.id', 'm.user_id')
      .select(['m.user_id as userId', 'u.username', 'u.display_name as displayName', 'm.can_write as write'])
      .where('m.smsi_id', '=', id)
      .orderBy('u.username')
      .execute();
    const acces = accesPerimetre(sql.val(id), sql.ref('u.id'));
    const herites = await this.db.k
      .selectFrom('users as u')
      .select(['u.id as userId', 'u.username', 'u.display_name as displayName', acces.as('write')])
      .where(actif)
      .where(acces, 'is not', null)
      .where((eb) =>
        eb.or([
          eb.not(
            eb.exists(
              eb
                .selectFrom('grc_members as m')
                .select('m.user_id')
                .where('m.smsi_id', '=', id)
                .whereRef('m.user_id', '=', 'u.id'),
            ),
          ),
          // Membre direct en lecture, mais en écriture par un parent : le niveau hérité est affiché en plus.
          eb.exists(
            eb
              .selectFrom('grc_members as m')
              .select('m.user_id')
              .where('m.smsi_id', '=', id)
              .whereRef('m.user_id', '=', 'u.id')
              .where('m.can_write', '=', false)
              .where(acces, '=', true),
          ),
        ]),
      )
      .orderBy('u.username')
      .limit(1000)
      .execute();
    return [
      ...directs.map((m) => ({ ...m, herite: false })),
      ...herites.map((m) => ({ ...m, write: m.write === true, herite: true })),
    ];
  }
  async setMember(id: string, target: string, write: boolean | null, user: SessionUser, ip: string) {
    await this.permission(user, 'pilotage', 'administrer');
    await this.access(id, user, true);
    return this.db.tx(async (c) => {
      await this.verrouillerPerimetre(c, id);
      await this.access(id, user, true, c);
      if (target === user.id && write !== true)
        throw new HttpError(
          409,
          'Conservez votre propre droit de gestion ; faites intervenir un autre administrateur pour le retirer.',
        );
      const k = surConnexion(c);
      const compte = await k
        .selectFrom('users')
        .select('id')
        .where('id', '=', target)
        .where('disabled', '=', false)
        .executeTakeFirst();
      if (!compte) throw new HttpError(404, 'Compte actif introuvable.');
      if (write === null)
        await k.deleteFrom('grc_members').where('smsi_id', '=', id).where('user_id', '=', target).execute();
      else
        await k
          .insertInto('grc_members')
          .values({ smsi_id: id, user_id: target, can_write: write })
          .onConflict((oc) => oc.columns(['smsi_id', 'user_id']).doUpdateSet({ can_write: write }))
          .execute();
      // La désignation ferme les sessions de la personne (ses droits sont relus à la reconnexion).
      if (target !== user.id) await k.deleteFrom('sessions').where('user_id', '=', target).execute();
      await this.db.audit(user, ip, 'grc.membership.changed', id, { userId: target, write }, c);
      await this.notify(c, id, 1, id, 'pilotage', user.username);
    }, user.username);
  }
  async policy(id: string, user: SessionUser) {
    const s = await this.access(id, user);
    return this.business.version(s.businessVersion);
  }
  /** Politique métier épinglée d'un périmètre, sans contrôle d'accès : l'appelant a déjà autorisé l'opération. */
  async politiqueDe(smsi: string, c?: Client) {
    const r = await (c ? surConnexion(c) : this.db.k)
      .selectFrom('grc_smsis')
      .select('business_version as v')
      .where('id', '=', smsi)
      .executeTakeFirst();
    if (!r) throw new HttpError(404, 'Périmètre introuvable.');
    return this.business.version(r.v);
  }
  async selectMethod(smsi: string, id: string, version: number, expected: number, user: SessionUser, ip: string) {
    await this.permission(user, 'pilotage', 'administrer');
    if (methodeSansMatrice((await this.risks.method(smsi, id, version, user)).definition))
      throw new HttpError(422, REFUS_SANS_MATRICE);
    return this.db.tx(async (c) => {
      await this.verrouillerPerimetre(c, smsi);
      const current = await this.access(smsi, user, true, c);
      if (current.version !== expected) throw new HttpError(412, 'Le périmètre a changé.');
      await surConnexion(c)
        .updateTable('grc_smsis')
        .set((eb) => ({
          risk_method_id: id,
          risk_method_version: version,
          version: eb('version', '+', 1),
          updated_at: sql<Date>`now()`,
        }))
        .where('id', '=', smsi)
        .execute();
      await this.db.audit(
        user,
        ip,
        'grc.method.selected',
        smsi,
        { methodId: id, version, previousMethodId: current.riskMethodId, previousVersion: current.riskMethodVersion },
        c,
      );
      await this.notify(c, smsi, current.version + 1, smsi, 'pilotage', user.username);
      return this.access(smsi, user, false, c);
    }, user.username);
  }
  async adoptPolicy(smsi: string, version: number, expected: number, user: SessionUser, ip: string) {
    await this.permission(user, 'pilotage', 'administrer');
    const policy = await this.business.version(version);
    return this.db.tx(async (c) => {
      await this.verrouillerPerimetre(c, smsi);
      const current = await this.access(smsi, user, true, c);
      if (current.version !== expected) throw new HttpError(412, 'Le SMSI a changé.');
      const rows = (
        await surConnexion(c)
          .selectFrom('grc_objects')
          .select(['kind', 'data'])
          .where('smsi_id', '=', smsi)
          .where('archived', '=', false)
          .where('kind', 'in', ['action', 'task_series', 'measure', 'evidence', 'control'])
          .execute()
      ).map((o) => ({ kind: o.kind, data: o.data as Record<string, unknown> }));
      for (const o of rows) {
        if (
          (o.kind === 'action' && !policy.definition.statuses.some((s) => s.id === o.data.status)) ||
          (['action', 'task_series'].includes(o.kind) &&
            !policy.definition.catalogues.actionCategories.some((s) => s.id === o.data.category)) ||
          (o.kind === 'measure' &&
            !!o.data.category &&
            !policy.definition.catalogues.measureCategories.some((s) => s.id === o.data.category)) ||
          (o.kind === 'evidence' &&
            !!o.data.category &&
            !policy.definition.catalogues.proofCategories.some((s) => s.id === o.data.category)) ||
          (o.kind === 'control' &&
            !!o.data.category &&
            !policy.definition.catalogues.controlTypes.some((s) => s.id === o.data.category)) ||
          (o.kind === 'control' &&
            !!o.data.frequency &&
            !policy.definition.catalogues.frequencies.some((s) => s.id === o.data.frequency))
        )
          throw new HttpError(
            409,
            'Des fiches utilisent des états, catégories ou fréquences supprimés : publication incompatible.',
          );
      }
      await surConnexion(c)
        .updateTable('grc_smsis')
        .set((eb) => ({ business_version: version, version: eb('version', '+', 1), updated_at: sql<Date>`now()` }))
        .where('id', '=', smsi)
        .execute();
      await this.db.audit(
        user,
        ip,
        'grc.policy.adopted',
        smsi,
        { previousVersion: current.businessVersion, version },
        c,
      );
      await this.notify(c, smsi, current.version + 1, smsi, 'pilotage', user.username);
      return this.access(smsi, user, false, c);
    }, user.username);
  }
  async raw(id: string, c?: Client, lock = false) {
    let q = objets(c ? surConnexion(c) : this.db.k).where('id', '=', id);
    if (lock) q = q.forUpdate();
    const row = await q.executeTakeFirst();
    return row ? versObjet(row) : null;
  }
  async object(smsi: string, id: string, user: SessionUser, write = false, c?: Client) {
    const brut = await this.raw(id, c);
    // Élément d'un registre : l'accès suit le registre (droits attribués, module, périmètres), pas un périmètre seul.
    if (brut?.registreId && brut.smsiId === smsi) {
      await this.registres.exigerElement(user, brut, write ? 'gerer' : 'lire', c);
      return brut;
    }
    await this.access(smsi, user, write, c);
    const o = await this.raw(id, c);
    if (!o || o.smsiId !== smsi) throw new HttpError(404, 'Objet introuvable.');
    await this.permission(user, GRC_MODULES[o.kind], write ? 'modifier' : 'lire');
    return o;
  }
  async listObjects(
    smsi: string,
    user: SessionUser,
    kind: GrcKind,
    search = '',
    offset = 0,
    filters: { status?: string; ownerId?: string; domain?: string; entity?: string } = {},
  ) {
    await this.access(smsi, user);
    await this.permission(user, GRC_MODULES[kind], 'lire');
    const motif = '%' + search.replace(/[\\%_]/g, '\\$&') + '%';
    // Éléments des registres partagés avec ce périmètre (référence ailleurs) : visibles aussi ici, une seule fois.
    const partages = ['action', 'nonconformity', 'task_series'].includes(kind)
      ? await this.registres.partagesLisibles(user, smsi)
      : [];
    const masques = await this.registres.inaccessibles(user, smsi);
    let filtre = this.db.k
      .selectFrom('grc_objects')
      .where((eb) =>
        partages.length
          ? eb.or([eb('smsi_id', '=', smsi), eb('registre_id', 'in', partages)])
          : eb('smsi_id', '=', smsi),
      )
      .where('kind', '=', kind)
      .where('archived', '=', false)
      .where('name', 'ilike', motif);
    if (masques.length)
      filtre = filtre.where((eb) => eb.or([eb('registre_id', 'is', null), eb('registre_id', 'not in', masques)]));
    // Filtres sur des champs de la fiche : clés d'une liste fermée, passées en paramètre (data->>$n).
    for (const [cle, v] of Object.entries(filters)) {
      if (!['status', 'ownerId', 'domain', 'entity'].includes(cle) || !v) continue;
      filtre = filtre.where(sql<string>`data->>${cle}`, '=', v);
    }
    const { n: total } = await filtre.select(sql<number>`count(*)::int`.as('n')).executeTakeFirstOrThrow();
    const rows = await filtre
      .select(COLONNES_OBJET)
      .orderBy('updated_at', 'desc')
      .orderBy('id')
      .limit(50)
      .offset(offset)
      .execute();
    return { items: rows.map(versObjet), total, nextOffset: offset + 50 < total ? offset + 50 : null };
  }
  /** Responsables proposés : comptes actifs du périmètre qui peuvent consulter le pilotage (lot U4). Un compte réduit
      à l'écran mural, aux évaluations IA ou aux documents n'est pas proposé. */
  async owners(smsi: string, user: SessionUser) {
    await this.access(smsi, user);
    const rows = await this.db.k
      .selectFrom('users as u')
      .select(['u.id', 'u.username', 'u.display_name as displayName'])
      .where(actif)
      .where((eb) => eb(smsiVisible(sql.val(smsi), sql.ref('u.id')), '=', true))
      .orderBy('u.username')
      .limit(1000)
      .execute();
    const out = [];
    for (const r of rows) {
      const eff = effectivePermissions(await loadGrants(this.db.pool, r.id));
      if (LECTURE_PILOTAGE.some((p) => eff.has(p))) out.push(r);
    }
    return out;
  }
  /** `ouvert` (actions et tâches récurrentes, ADR 0092 lot 2) : « Attribuer à » accepte tout compte actif, car la
      désignation donne à la personne l'accès à l'élément ; ailleurs, le responsable doit déjà accéder au périmètre. */
  async checkOwner(smsi: string, owner: unknown, c: Client, ouvert = false) {
    if (owner == null) return;
    if (
      typeof owner !== 'string' ||
      !(await surConnexion(c)
        .selectFrom('users as u')
        .innerJoin('grc_smsis as s', (j) => j.on('s.id', '=', smsi))
        .select('u.id')
        .where('u.id', '=', owner)
        .where(actif)
        .where((eb) => eb.or([sql<boolean>`${ouvert}`, eb(smsiVisible(sql.ref('s.id'), sql.ref('u.id')), '=', true)]))
        .executeTakeFirst())
    )
      throw new HttpError(
        422,
        ouvert
          ? 'Le responsable doit être un compte actif.'
          : 'Le responsable doit être un compte actif autorisé dans ce SMSI.',
      );
  }
  async normalize(
    smsi: string,
    kind: GrcKind,
    data: Record<string, unknown>,
    user: SessionUser,
    c: Client,
    previous?: GrcObject,
  ) {
    if (Buffer.byteLength(JSON.stringify(data)) > 256 * 1024)
      throw new HttpError(413, 'Une fiche est limitée à 256 Ko.');
    if (kind === 'action') {
      const d = TaskData.parse(data);
      const policy = (await this.politiqueDe(smsi, c)).definition;
      const state = policy.statuses.find((s) => s.id === d.status);
      if (!state || !policy.catalogues.actionCategories.some((x) => x.id === d.category))
        throw new HttpError(422, 'État ou catégorie inconnus de la politique publiée.');
      if (
        previous &&
        previous.data.status !== d.status &&
        !policy.transitions.some((t) => t.from === previous.data.status && t.to === d.status)
      )
        throw new HttpError(409, 'Cette transition n’est pas autorisée par le workflow.');
      if (!previous && (d.seriesId || d.occurrenceKey))
        throw new HttpError(422, 'L’origine récurrente est réservée à l’automate.');
      if (!previous && state.terminal) throw new HttpError(422, 'Créer une action dans un état ouvert.');
      if (state.terminal && d.justification.trim().length < 10)
        throw new HttpError(422, 'Une clôture doit conserver sa justification.');
      if (previous && (previous.data.seriesId !== d.seriesId || previous.data.occurrenceKey !== d.occurrenceKey))
        throw new HttpError(422, 'L’origine de l’occurrence est immuable.');
      await this.annuaires.normaliser(smsi, d, c);
      await this.checkOwner(smsi, d.ownerId, c, true);
      // Tâches (ADR 0111) : le responsable d'une tâche est un simple affichage, il n'ouvre l'action à personne (l'accès ne
      // lit que `ownerId` et `responsable` de l'action). Seule une désignation nouvelle ou changée est contrôlée (compte
      // actif, groupe ou fonction existants) : une désignation déjà enregistrée ne bloque pas la mise à jour de l'action.
      // Comparaison par type et identifiant : jsonb ne conserve pas l'ordre des clés, une sérialisation différerait toujours.
      const cle = (r: unknown) =>
        r && typeof r === 'object' ? `${(r as ResponsableRef).type}:${(r as ResponsableRef).id}` : null;
      const avant = new Map(
        ((previous?.data.taches as { id: string; responsable?: unknown }[] | undefined) ?? []).map((t) => [
          t.id,
          cle(t.responsable),
        ]),
      );
      for (const t of d.taches ?? [])
        if (t.responsable && avant.get(t.id) !== cle(t.responsable))
          await this.annuaires.resoudre(smsi, t.responsable, c);
      if (new Set(d.dependencies).size !== d.dependencies.length) throw new HttpError(422, 'Dépendances dupliquées.');
      if (previous && d.dependencies.length) {
        // Parcours des dépendances (jsonb) depuis les dépendances déclarées : retrouver l'action elle-même = cycle.
        const cycle = await sql<{ x: number }>`WITH RECURSIVE chain(id) AS (
            SELECT unnest(${d.dependencies}::uuid[])
            UNION
            SELECT (jsonb_array_elements_text(o.data->'dependencies'))::uuid
              FROM grc_objects o JOIN chain ch ON ch.id = o.id WHERE o.smsi_id = ${smsi} AND o.kind = 'action')
          SELECT 1 AS x FROM chain WHERE id = ${previous.id} LIMIT 1`.execute(surConnexion(c));
        if (cycle.rows.length) throw new HttpError(409, 'Dépendance circulaire interdite.');
      }
      for (const id of d.dependencies) {
        if (previous?.id === id) throw new HttpError(422, 'Une action ne dépend pas d’elle-même.');
        const a = await this.object(smsi, id, user, false, c);
        if (a.kind !== 'action') throw new HttpError(422, 'Dépendance : action attendue.');
        if (state.terminal && !policy.statuses.find((s) => s.id === a.data.status)?.terminal)
          throw new HttpError(409, 'Terminez les dépendances avant de clôturer.');
      }
      return d;
    }
    if (kind === 'task_series') {
      const d = SeriesData.parse(data);
      const policy = (await this.politiqueDe(smsi, c)).definition;
      if (!policy.catalogues.actionCategories.some((x) => x.id === d.category))
        throw new HttpError(422, 'Catégorie de récurrence inconnue.');
      await this.annuaires.normaliser(smsi, d, c);
      await this.checkOwner(smsi, d.ownerId, c, true);
      for (const ref of d.refs) await this.resolve(smsi, ref, user, c);
      await this.metriques.verifierAssociation(smsi, d.metriques ?? [], metriquesSerie(previous ?? null), user, c);
      return d;
    }
    if (kind === 'risk') {
      const d = RiskData.parse(data);
      await this.checkOwner(smsi, d.ownerId, c);
      await this.checkTypedRefs(smsi, kind, d, user, c);
      const method = await this.risks.method(smsi, d.methodId, d.methodVersion, user, c);
      // Pas de nouvelle appréciation sans matrice (BUG-024) ; un risque déjà apprécié avec sa méthode reste modifiable.
      if (
        methodeSansMatrice(method.definition) &&
        (!previous || (previous.data as { methodId?: string }).methodId !== d.methodId)
      )
        throw new HttpError(422, REFUS_SANS_MATRICE);
      this.risks.validateStages(method.definition, d.stages);
      if (d.reviewAt && !validDate(d.reviewAt)) throw new HttpError(422, 'Date de réévaluation invalide.');
      for (const [key, stage] of Object.entries(d.stages)) {
        if (
          method.definition.reevaluation.requireApproval &&
          stage.status === 'validated' &&
          (previous?.data.stages as RiskData['stages'] | undefined)?.[key]?.status !== 'validated'
        )
          await this.permission(user, 'pilotage', 'administrer');
        for (const value of Object.values(stage.values))
          if (Array.isArray(value)) for (const ref of value) await this.resolve(smsi, ref, user, c);
      }
      if (!method.definition.strategies.some((s) => s.kind === d.strategy))
        throw new HttpError(422, 'Stratégie absente de cette méthode.');
      return d;
    }
    if (kind === 'framework') throw new HttpError(409, 'Utilisez la publication versionnée du référentiel.');
    if (kind === 'requirement')
      throw new HttpError(409, 'Les exigences se publient avec leur référentiel pour conserver la version exacte.');
    if (kind in PILOTAGE_SCHEMAS) {
      data = PILOTAGE_SCHEMAS[kind as keyof typeof PILOTAGE_SCHEMAS].parse(data);
      // Porteur d'une mesure (ADR 0118) : une seule désignation (une personne reste portée par `ownerId`), contrôlée comme
      // celle d'une action. Simple affichage : une mesure n'appartient à aucun registre, son accès suit le périmètre et
      // le module Audit, jamais la désignation. Seule une désignation nouvelle ou changée est résolue (comme les tâches
      // d'une action, ADR 0111) : une désignation déjà enregistrée ne bloque pas la mise à jour de la mesure. Comparaison
      // par type et identifiant (jsonb ne conserve pas l'ordre des clés).
      if (kind === 'measure') {
        const d = data as { ownerId: string | null; responsable?: ResponsableRef | null };
        const avant = previous?.data.responsable as ResponsableRef | null | undefined;
        await this.annuaires.normaliser(
          smsi,
          d,
          c,
          !d.responsable || d.responsable.type !== avant?.type || d.responsable.id !== avant?.id,
        );
      }
      await this.checkTypedRefs(smsi, kind, data, user, c);
      if (kind === 'risk_study') await this.checkStudyConfiguration(smsi, data, previous, c);
      if (
        kind === 'sr_ov' ||
        kind === 'feared_event' ||
        kind === 'strategic_scenario' ||
        kind === 'operational_scenario'
      )
        await this.studyConfig.verifierNiveaux(smsi, kind, data, previous?.data, c);
      if (kind === 'nonconformity' && previous?.data.status === 'closed')
        throw new HttpError(409, 'Conservez la clôture : rouvrez le constat avec un motif ou créez-en un nouveau.');
      if (kind === 'nonconformity' && previous && data.recidiveRef === 'object:' + previous.id)
        throw new HttpError(422, 'Un constat ne peut pas être la récidive de lui-même.');
      if (kind === 'control') {
        for (const field of ['result', 'performedAt', 'seriesRef'])
          if (data[field] !== previous?.data[field])
            throw new HttpError(422, 'Les réalisations et la planification sont enregistrées par une commande dédiée.');
        if (
          previous &&
          ['objective', 'scope', 'method', 'criteria'].some((field) => data[field] !== previous.data[field])
        ) {
          delete data.result;
          delete data.performedAt;
        }
      }
      // Revue de direction validée (9.3.3, BUG-075) : la décision de la direction ne se défait que par la réouverture,
      // réservée à qui administre le pilotage (la validation elle-même passe par la commande de validation).
      if (
        kind === 'management_review' &&
        previous?.data.status === 'validated' &&
        !user.rights.can('pilotage', 'administrer')
      )
        throw new HttpError(
          403,
          'Cette revue de direction est validée : seul un administrateur du pilotage peut la rouvrir pour la modifier.',
        );
      if (
        (kind === 'evidence' && ['validated', 'rejected'].includes(String(data.status))) ||
        (kind === 'nonconformity' && (data.status === 'closed' || data.effectiveness !== 'pending')) ||
        (['continuity_plan', 'management_review'].includes(kind) && data.status === 'validated')
      ) {
        throw new HttpError(422, 'Utilisez la commande de vérification ou validation pour conserver la décision.');
      }
      if (
        kind === 'nonconformity' &&
        (data.closedAt || data.closureNote || data.effectivenessNote || data.closureOpenLinksReason)
      )
        throw new HttpError(422, 'La clôture et l’efficacité sont enregistrées par une décision dédiée.');
      if (
        kind === 'continuity_exercise' &&
        data.status === 'done' &&
        (!data.performedAt || data.result === 'pending' || String(data.lessons).trim().length < 10)
      )
        throw new HttpError(422, 'Renseignez la date, le résultat et le retour d’expérience de l’exercice.');
      for (const ref of grcReferences(data)) await this.resolve(smsi, ref, user, c);
    }
    await this.checkOwner(smsi, data.ownerId, c);
    if (data.refs !== undefined) {
      if (!Array.isArray(data.refs) || data.refs.length > 100)
        throw new HttpError(422, 'Au plus 100 références par fiche.');
      for (const ref of data.refs) await this.resolve(smsi, GrcRef.parse(ref), user, c);
    }
    const catalogue =
      kind === 'measure'
        ? 'measureCategories'
        : kind === 'evidence'
          ? 'proofCategories'
          : kind === 'control'
            ? 'controlTypes'
            : null;
    if (catalogue && data.category) {
      const p = await this.policy(smsi, user);
      if (!p.definition.catalogues[catalogue].some((x) => x.id === data.category))
        throw new HttpError(422, 'Catégorie absente de la politique métier publiée.');
    }
    if (
      kind === 'control' &&
      data.frequency &&
      !(await this.policy(smsi, user)).definition.catalogues.frequencies.some((x) => x.id === data.frequency)
    )
      throw new HttpError(422, 'Fréquence absente de la politique publiée.');
    return data;
  }
  /** Liaison de configuration d'une étude EBIOS RM (ADR 0038) : chaque élément épinglé doit exister, être visible et convenir. */
  private async checkStudyConfiguration(
    smsi: string,
    data: Record<string, unknown>,
    previous: GrcObject | undefined,
    c: Client,
  ) {
    const pins = studyPins(data);
    if (!pins.length) return;
    if (!this.methodBindings) throw new HttpError(503, 'Catalogue de configuration indisponible.');
    const before = previous ? studyPins(previous.data) : [];
    for (const { ref, kind } of pins)
      await this.methodBindings.checkAnalysisPin(
        smsi,
        ref,
        kind,
        'ebios_rm',
        // « Déjà épinglé » : même élément déjà lié par l'étude (un archivage ultérieur ne bloque pas une étude qui l'utilise).
        before.find((x) => x.ref.item === ref.item && x.ref.version === ref.version)?.ref ?? null,
        c,
      );
  }
  /** Usage « analyse » du catalogue : l'étude épingle (élément, version) ; l'enregistrement est immuable. */
  async recordStudyUsage(c: Client, o: GrcObject, user: { username: string }) {
    const pins = o.kind === 'risk_study' ? studyPins(o.data) : [];
    if (pins.length && this.methodBindings)
      await this.methodBindings.recordUsage(
        c,
        user,
        { kind: 'analysis', id: o.id, version: o.version },
        pins.map((x) => x.ref),
      );
  }
  async createObject(smsi: string, input: GrcObjectBody, user: SessionUser, ip: string) {
    const body = GrcObjectBody.parse(input);
    const famille = registreKindOf(body.kind, body.data);
    if (body.registreId && !famille) throw new HttpError(422, 'Ce type d’objet n’appartient à aucun registre.');
    return this.db.tx(async (c) => {
      const registreId = await this.registreDeCreation(c, smsi, body.kind, famille, body.registreId, user);
      const data = await this.normalize(smsi, body.kind, body.data, user, c);
      const o = await this.insert(c, smsi, body.kind, body.name, data, user, ip, registreId);
      await this.recordStudyUsage(c, o, user);
      return o;
    }, user.username);
  }
  /** Registre d'accueil d'une création : celui qui est choisi (gestion ou attribution du registre exigée, périmètre de
      référence = périmètre de l'URL) ou, sans choix, le registre par défaut (droit de module et accès au périmètre exigés). */
  async registreDeCreation(
    c: Client,
    smsi: string,
    kind: GrcKind,
    famille: ReturnType<typeof registreKindOf>,
    registreId: string | null | undefined,
    user: SessionUser,
  ): Promise<string | null> {
    if (!registreId) {
      await this.access(smsi, user, true, c);
      await this.permission(user, GRC_MODULES[kind], 'modifier');
      return null;
    }
    if (!famille) throw new HttpError(422, 'Ce type d’objet n’appartient à aucun registre.');
    const reg = await this.registres.brut(registreId, c);
    if (!reg || reg.archived) throw new HttpError(404, 'Registre introuvable, archivé ou non accessible.');
    if (reg.kind !== famille || reg.referenceId !== smsi)
      throw new HttpError(422, 'Ce registre n’accueille pas ce type d’élément pour ce périmètre.');
    // Qui gère le registre y crée ; la personne à qui le registre est attribué aussi (ADR 0092, lot 2) : elle gère ensuite
    // ce qu'elle a créé, sans pouvoir modifier ce que d'autres y ont créé.
    if (!(await this.registres.designeSurRegistre(user, reg, c)))
      await this.registres.exiger(user, reg, null, 'gerer', c, GRC_MODULES[kind]);
    else await this.modules.assert(GRC_MODULES[kind]);
    return reg.id;
  }
  /** Repère enregistré d'un scénario EBIOS RM (ADR 0122), à écrire avec la fiche, ou null s'il ne change pas. Attribué à
      la création dans une étude, au premier rattachement à une étude ou au rattachement à une autre étude ; détaché, le
      scénario garde son repère et le retrouve s'il revient dans la même étude. Le numéro sort du compteur de l'étude et du
      type, verrouillé par ligne jusqu'à la fin de la transaction : deux créations simultanées reçoivent deux numéros
      successifs, et un numéro n'est jamais rendu (archivage compris). Le client n'écrit jamais le repère. */
  async repereAAttribuer(
    c: Client,
    smsi: string,
    kind: GrcKind,
    data: unknown,
    actuel: { repereEtudeId: string | null } | null,
  ): Promise<{ repere: number; repere_etude_id: string } | null> {
    if (!estTypeRepere(kind) || !isObject(data)) return null;
    const ref = data.studyRef;
    if (typeof ref !== 'string' || !/^object:[0-9a-f-]{36}$/.test(ref)) return null;
    const etude = ref.slice(7);
    if (actuel?.repereEtudeId === etude) return null;
    const k = surConnexion(c);
    const existe = await k
      .selectFrom('grc_objects')
      .select('id')
      .where('id', '=', etude)
      .where('smsi_id', '=', smsi)
      .where('kind', '=', 'risk_study')
      .executeTakeFirst();
    if (!existe) return null;
    const { dernier } = await k
      .insertInto('grc_reperes_etudes')
      .values({ etude_id: etude, kind, dernier: 1 })
      .onConflict((oc) =>
        oc.columns(['etude_id', 'kind']).doUpdateSet((eb) => ({ dernier: eb('grc_reperes_etudes.dernier', '+', 1) })),
      )
      .returning('dernier')
      .executeTakeFirstOrThrow();
    return { repere: dernier, repere_etude_id: etude };
  }
  async insert(
    c: Client,
    smsi: string,
    kind: GrcKind,
    name: string,
    data: unknown,
    user: { id?: string; username: string },
    ip: string,
    registreId: string | null = null,
  ) {
    // Tout élément d'une famille de registre en a un : à défaut de choix, le registre par défaut du périmètre.
    const famille = registreKindOf(kind, isObject(data) ? data : {});
    const registre = famille ? (registreId ?? (await this.registres.defautPour(c, smsi, famille))) : null;
    const repere = await this.repereAAttribuer(c, smsi, kind, data, null);
    const o = versObjet(
      await surConnexion(c)
        .insertInto('grc_objects')
        .values({
          smsi_id: smsi,
          kind,
          module: GRC_MODULES[kind],
          name,
          data: JSON.stringify(data),
          created_by: user.username,
          updated_by: user.username,
          registre_id: registre,
          ...repere,
        })
        .returning(COLONNES_OBJET)
        .executeTakeFirstOrThrow(),
    );
    await this.snapshot(c, o, 'Création');
    await this.db.audit(user, ip, 'grc.object.created', o.id, { smsiId: smsi, kind }, c);
    await this.notify(c, o.id, o.version, smsi, GRC_MODULES[kind], user.username);
    return o;
  }
  async updateObject(smsi: string, id: string, input: GrcObjectBody, expected: number, user: SessionUser, ip: string) {
    const body = GrcObjectBody.parse(input);
    return this.db.tx(async (c) => {
      const previous = await this.object(smsi, id, user, true, c);
      const current = await this.raw(id, c, true);
      if (!current || current.version !== expected)
        throw new HttpError(412, 'La fiche a changé. Rechargez avant de confirmer.');
      if (body.kind !== previous.kind || current.archived) throw new HttpError(409, 'Type immuable ou fiche archivée.');
      if (body.registreId && body.registreId !== current.registreId)
        throw new HttpError(422, 'Le registre d’un élément ne se change pas par une modification.');
      const data = await this.normalize(smsi, body.kind, body.data, user, c, current);
      const o = await this.write(c, current, body.name, data, user, ip, 'Modification');
      if (o.kind === 'task_series') await this.tasks.suivreResponsable(c, current, o, user, ip);
      await this.recordStudyUsage(c, o, user);
      return o;
    }, user.username);
  }
  async write(
    c: Client,
    current: GrcObject,
    name: string,
    data: unknown,
    user: { id?: string; username: string },
    ip: string,
    reason: string,
  ) {
    const k = surConnexion(c);
    // Repère (ADR 0122) : posé par la même écriture, sans version supplémentaire ; jamais sur une fiche archivée.
    const repere =
      estTypeRepere(current.kind) && !current.archived
        ? await this.repereAAttribuer(
            c,
            current.smsiId,
            current.kind,
            data,
            await k
              .selectFrom('grc_objects')
              .select('repere_etude_id as repereEtudeId')
              .where('id', '=', current.id)
              .executeTakeFirstOrThrow(),
          )
        : null;
    const next = versObjet(
      await k
        .updateTable('grc_objects')
        .set((eb) => ({
          name,
          data: JSON.stringify(data),
          version: eb('version', '+', 1),
          updated_by: user.username,
          updated_at: sql<Date>`now()`,
          ...repere,
        }))
        .where('id', '=', current.id)
        .returning(COLONNES_OBJET)
        .executeTakeFirstOrThrow(),
    );
    // Récurrence changée : la série repart de sa première occurrence.
    if (next.kind === 'task_series' && hash(current.data.recurrence) !== hash(next.data.recurrence))
      await k.updateTable('grc_series').set({ next_index: 0 }).where('object_id', '=', next.id).execute();
    await this.snapshot(c, next, reason);
    await this.db.audit(
      user,
      ip,
      'grc.object.updated',
      next.id,
      { smsiId: next.smsiId, version: next.version, reason },
      c,
    );
    await this.notify(c, next.id, next.version, next.smsiId, GRC_MODULES[next.kind], user.username);
    return next;
  }
  /** Contribution à une action : avancement seulement (statut et compte rendu), jamais la définition de l'élément.
      Réservée aux éléments d'un registre ; le rôle de contributeur suffit, sans droit de modification de module. */
  async contribuer(
    smsi: string,
    id: string,
    input: ContributionAction,
    expected: number,
    user: SessionUser,
    ip: string,
  ) {
    const b = ContributionAction.parse(input);
    return this.db.tx(async (c) => {
      const current = await this.raw(id, c, true);
      if (!current || current.smsiId !== smsi || !current.registreId) throw new HttpError(404, 'Objet introuvable.');
      await this.registres.exigerElement(user, current, 'contribuer', c);
      if (current.kind !== 'action') throw new HttpError(422, 'La contribution concerne les actions.');
      if (current.archived) throw new HttpError(409, 'Fiche archivée.');
      if (current.version !== expected) throw new HttpError(412, 'La fiche a changé. Rechargez avant de confirmer.');
      const policy = (await this.politiqueDe(smsi, c)).definition;
      const etat = policy.statuses.find((s) => s.id === b.status);
      if (!etat) throw new HttpError(422, 'État inconnu de la politique publiée.');
      if (
        current.data.status !== b.status &&
        !policy.transitions.some((t) => t.from === current.data.status && t.to === b.status)
      )
        throw new HttpError(409, 'Cette transition n’est pas autorisée par le workflow.');
      const justification = b.justification ?? String(current.data.justification ?? '');
      if (etat.terminal && justification.trim().length < 10)
        throw new HttpError(422, 'Une clôture doit conserver sa justification.');
      const dependances = Array.isArray(current.data.dependencies) ? (current.data.dependencies as string[]) : [];
      if (etat.terminal && dependances.length) {
        const ouvertes = (
          await surConnexion(c)
            .selectFrom('grc_objects')
            .select(sql<string | null>`data->>'status'`.as('s'))
            .where('id', 'in', dependances)
            .execute()
        ).filter((r) => !policy.statuses.find((x) => x.id === r.s)?.terminal);
        if (ouvertes.length) throw new HttpError(409, 'Terminez les dépendances avant de clôturer.');
      }
      return this.write(
        c,
        current,
        current.name,
        { ...current.data, status: b.status, justification },
        user,
        ip,
        'Contribution : avancement',
      );
    }, user.username);
  }
  async archive(smsi: string, id: string, expected: number, user: SessionUser, ip: string) {
    return this.db.tx(async (c) => {
      const current = await this.object(smsi, id, user, true, c);
      if (current.registreId) await this.registres.exigerElement(user, current, 'gerer', c, 'supprimer');
      else await this.permission(user, GRC_MODULES[current.kind], 'supprimer');
      const fresh = (await this.raw(id, c, true))!;
      if (fresh.version !== expected) throw new HttpError(412, 'Version obsolète.');
      await surConnexion(c).updateTable('grc_objects').set({ archived: true }).where('id', '=', id).execute();
      return this.write(
        c,
        { ...fresh, archived: true },
        fresh.name,
        fresh.data,
        user,
        ip,
        'Archivage ; liens et historique conservés',
      );
    }, user.username);
  }
  async snapshot(c: Client, o: GrcObject, reason: string) {
    await surConnexion(c)
      .insertInto('grc_object_versions')
      .values({
        object_id: o.id,
        smsi_id: o.smsiId,
        version: o.version,
        snapshot: JSON.stringify(o),
        reason,
        created_by: o.updatedBy,
      })
      .execute();
  }
  async history(smsi: string, id: string, user: SessionUser, before = 2147483647) {
    await this.object(smsi, id, user);
    return this.db.k
      .selectFrom('grc_object_versions')
      .select(['version', 'snapshot', 'reason', 'created_by as createdBy', 'created_at as createdAt'])
      .where('object_id', '=', id)
      .where('version', '<', before)
      .orderBy('version', 'desc')
      .limit(50)
      .execute();
  }
  async notify(c: Client, id: string, version: number, smsi: string, module: Module, actor: string) {
    await c.query(`SELECT pg_notify('suivi_events',$1)`, [
      JSON.stringify({
        entity: 'grc',
        id,
        version,
        scope: smsi,
        module,
        author: actor,
        op: 'update',
        ts: new Date().toISOString(),
      }),
    ]);
  }
  /** Références typées des risques (lot U3, ADR 0027) : type de la cible, périmètre et droit de lecture vérifiés ;
      les références historiques n'existent que dans le périmètre commun. */
  async checkTypedRefs(smsi: string, kind: GrcKind, data: Record<string, unknown>, user: SessionUser, c?: Client) {
    for (const { champ, ref, cibles } of referencesTypees(kind, data)) {
      if (!GrcRef.safeParse(ref).success) throw new HttpError(422, `Référence invalide (${champ}).`);
      if (ficheHistorique(ref) && smsi !== DEFAULT_SMSI)
        throw new HttpError(422, 'Les fiches historiques ne se relient que dans le périmètre commun.');
      const r = await this.resolve(smsi, ref, user, c);
      if (!cibleAutorisee(ref, ref.startsWith('object:') ? (r.kind as GrcKind) : null, cibles))
        throw new HttpError(422, `Cible non autorisée (${champ}) : ${GRC_LABELS[r.kind as GrcKind] ?? r.kind}.`);
    }
  }
  async resolve(
    smsi: string,
    ref: string,
    user: SessionUser,
    c?: Client,
  ): Promise<{
    ref: string;
    name: string;
    module: Module;
    kind: string;
    version: number;
    data: Record<string, unknown>;
    archived?: boolean;
  }> {
    if (ref.startsWith('object:')) {
      const o = await this.object(smsi, ref.slice(7), user, false, c);
      return {
        ref,
        name: o.name,
        module: GRC_MODULES[o.kind],
        kind: o.kind,
        version: o.version,
        data: o.data,
        archived: o.archived,
      };
    }
    if (ref.startsWith('requirement:')) {
      await this.permission(user, 'audit', 'lire');
      const [, id, version, ...rest] = ref.split(':');
      const f = await this.frameworks.version(smsi, id!, Number(version), user, c);
      const r = f.definition.requirements.find((r) => r.id === rest.join(':'));
      if (!r) throw new HttpError(404, 'Exigence publiée introuvable.');
      return { ref, name: r.title, module: 'audit', kind: 'requirement', version: Number(version), data: r };
    }
    if (ref.startsWith('document:')) {
      await this.permission(user, 'documents', 'lire');
      const [, id, version] = ref.split(':');
      const row = await (c ? surConnexion(c) : this.db.k)
        .selectFrom('documents as d')
        .innerJoin('document_versions as v', 'v.document_id', 'd.id')
        .select(['d.title as name', 'v.filename as title'])
        .where('d.id', '=', id!)
        .where('v.version', '=', Number(version))
        .where('d.deleted_at', 'is', null)
        .executeTakeFirst();
      if (!row) throw new HttpError(404, 'Version de preuve inaccessible.');
      return {
        ref,
        name: row.name || row.title,
        module: 'documents',
        kind: 'evidence',
        version: Number(version),
        data: { documentId: id, version: Number(version) },
      };
    }
    const [, key, ...rest] = ref.split(':');
    if (!key) throw new HttpError(422, 'Référence invalide.');
    const id = rest.join(':');
    const data = (await this.legacy.recompose(c))?.data ?? {};
    const mapping: Record<string, { module: Module; kind: string; values: unknown }> = {
      items: { module: 'audit', kind: 'requirement', values: data.items },
      processes: { module: 'pilotage', kind: 'process', values: data.processes },
      objectives: { module: 'pilotage', kind: 'objective', values: data.objectives },
      indicators: { module: 'pilotage', kind: 'indicator', values: data.indicators },
      suppliers: { module: 'fournisseurs', kind: 'supplier', values: data.suppliers },
      recurring: { module: 'pilotage', kind: 'task_series', values: data.recurring },
      incidents: { module: 'incidents', kind: 'incident', values: data.incidents },
      frameworks: { module: 'conformite', kind: 'framework', values: data.frameworks },
      evidences: { module: 'pilotage', kind: 'evidence', values: data.evidences },
      plans: { module: 'pilotage', kind: 'action', values: data.plans },
      scope: {
        module: 'pilotage',
        kind: 'context',
        values: [{ ...(isObject(data.scope) ? data.scope : {}), id: 'instance' }],
      },
      interested: { module: 'pilotage', kind: 'stakeholder', values: data.interested },
      swots: { module: 'pilotage', kind: 'swot', values: data.swots },
      roles: {
        module: 'pilotage',
        kind: 'governance',
        values: (Array.isArray(data.roles) ? data.roles : [])
          .filter(isObject)
          .map((r, i) => ({ ...r, id: typeof r.id === 'string' ? r.id : '@' + i })),
      },
      reviews: { module: 'pilotage', kind: 'management_review', values: data.reviews },
      soa: {
        module: 'pilotage',
        kind: 'soa',
        values: Object.entries(isObject(data.dda) ? data.dda : {}).map(([id, x]) => ({
          ...(isObject(x) ? x : {}),
          id,
        })),
      },
    };
    const source = mapping[key];
    if (!source) throw new HttpError(422, 'Origine de référence inconnue.');
    await this.permission(user, source.module, 'lire');
    const matches = (Array.isArray(source.values) ? source.values : []).filter(
      (v): v is JsonObject => isObject(v) && v.id === id,
    );
    if (matches.length !== 1) throw new HttpError(404, 'Source absente ou ambiguë.');
    const row = matches[0]!;
    return {
      ref,
      name: String(row.title ?? row.name ?? row.text ?? id),
      module: source.module,
      kind: source.kind,
      version: (await this.legacy.row(c))?.version ?? 0,
      data: row,
    };
  }
  async links(smsi: string, ref: string, user: SessionUser) {
    await this.access(smsi, user);
    const source = await this.resolve(smsi, ref, user);
    const k = this.db.k;
    const rows = await k
      .selectFrom('grc_links')
      .select(['id', 'source_ref', 'target_ref', 'type', 'note'])
      .where('smsi_id', '=', smsi)
      .where((eb) => eb.or([eb('source_ref', '=', ref), eb('target_ref', '=', ref)]))
      .orderBy('created_at')
      .orderBy('id')
      .limit(500)
      .execute();
    // Fiches qui citent la référence dans leurs champs (étapes d'étude, références, documents, champs liés) ; jsonpath
    // et opérateurs jsonb propres à PostgreSQL, valeurs liées.
    const liste = JSON.stringify([ref]);
    const parents = await objets(k)
      .where('smsi_id', '=', smsi)
      .where('archived', '=', false)
      .where(
        sql<boolean>`(jsonb_path_exists(data, '$.stages.*.values.*[*] ? (@ == $ref)', jsonb_build_object('ref', ${ref}::text))
          OR data->'refs' @> ${liste}::jsonb OR data->'documentRefs' @> ${liste}::jsonb
          OR data->>'auditRef' = ${ref} OR data->>'recidiveRef' = ${ref}
          OR EXISTS (SELECT 1 FROM unnest(${CHAMPS_LIES}::text[]) f WHERE data->f @> ${liste}::jsonb OR data->>f = ${ref}))`,
      )
      .orderBy('id')
      .limit(500)
      .execute();
    const historicalParents: { source_ref: string; target_ref: string }[] = [];
    {
      const state = (await this.legacy.recompose())?.data ?? {};
      // Processus, objectifs et indicateurs portent leur périmètre (BUG-055) ; les autres listes relèvent du périmètre commun.
      const parPerimetre = ['processes', 'objectives', 'indicators'];
      for (const key of [
        'items',
        'processes',
        'objectives',
        'indicators',
        'evidences',
        'plans',
        'recurring',
        'reviews',
      ]) {
        if (!parPerimetre.includes(key) && smsi !== DEFAULT_SMSI) continue;
        const values = (Array.isArray(state[key]) ? state[key] : [])
          .filter(isObject)
          .filter(
            (row) =>
              !parPerimetre.includes(key) ||
              (typeof row.smsi === 'string' && row.smsi ? row.smsi : DEFAULT_SMSI) === smsi,
          );
        for (const row of values) {
          if (typeof row.id === 'string' && grcReferences(row).includes(ref) && historicalParents.length < 500)
            historicalParents.push({ source_ref: `legacy:${key}:${row.id}`, target_ref: ref });
        }
      }
    }
    const derived = [
      ...grcReferences(source.data).map((target) => ({ source_ref: ref, target_ref: target })),
      ...parents.map((o) => ({ source_ref: 'object:' + o.id, target_ref: ref })),
      ...historicalParents,
    ];
    const augmented = [
      ...rows.map((r) => ({ ...r, derived: false })),
      ...derived.map((r) => ({
        ...r,
        id: 'field:' + hash(r).slice(0, 32),
        type: 'related_to',
        note: 'Référence saisie dans la fiche source',
        derived: true,
      })),
    ];
    const visible = [];
    const seen = new Set<string>();
    for (const r of augmented.slice(0, 500)) {
      const key = JSON.stringify([r.source_ref, r.target_ref, r.type]);
      if (seen.has(key)) continue;
      seen.add(key);
      try {
        const other = await this.resolve(smsi, r.source_ref === ref ? r.target_ref : r.source_ref, user);
        visible.push({
          ...r,
          sens: r.source_ref === ref ? ('sortant' as const) : ('entrant' as const),
          other: {
            ref: other.ref,
            name: other.name,
            kind: other.kind,
            archived: other.archived === true,
            ...(other.kind === 'requirement'
              ? { applicabilite: await this.applicabiliteExigence(smsi, other.ref, user) }
              : {}),
          },
        });
      } catch {
        /* Aucun libellé ni identifiant inaccessible transmis. */
      }
    }
    return visible;
  }
  /** Applicabilité de l'exigence dans CE périmètre (version courante de son évaluation), pour la lire à côté d'un lien ; un
      lien ne vaut ni couverture ni conformité. Null sans droit de lecture de la conformité ; « non évaluée » sans évaluation. */
  private async applicabiliteExigence(smsi: string, ref: string, user: SessionUser) {
    if (!user.rights.can('conformite', 'lire')) return null;
    const [, frameworkId, , ...rest] = ref.split(':');
    const e = await this.db.k
      .selectFrom('grc_requirement_assessments')
      .select('applicability')
      .where('smsi_id', '=', smsi)
      .where('framework_id', '=', frameworkId!)
      .where('requirement_id', '=', rest.join(':'))
      .orderBy('version', 'desc')
      .limit(1)
      .executeTakeFirst();
    return e?.applicability ?? 'non_evaluee';
  }
  async link(smsi: string, source: string, target: string, type: string, note: string, user: SessionUser, ip: string) {
    await this.access(smsi, user, true);
    return this.db.tx((c) => this.linkIn(c, smsi, source, target, type, note, user, ip), user.username);
  }
  /** Crée la relation dans la transaction de l'appelant. */
  async linkIn(
    c: Client,
    smsi: string,
    source: string,
    target: string,
    type: string,
    note: string,
    user: SessionUser,
    ip: string,
  ) {
    {
      await this.access(smsi, user, true, c);
      if (source === target) throw new HttpError(422, 'Une relation relie deux objets distincts.');
      if (smsi !== DEFAULT_SMSI && [source, target].some(ficheHistorique))
        throw new HttpError(
          422,
          'Les données de l’outil de suivi ne se relient que dans le périmètre de l’organisation.',
        );
      const from = await this.resolve(smsi, source, user, c);
      await this.permission(user, from.module, 'modifier');
      // Un élément d'un registre se relie avec le droit de le gérer (rôle attribué ou droit de module).
      if (source.startsWith('object:')) await this.object(smsi, source.slice(7), user, true, c);
      const to = await this.resolve(smsi, target, user, c);
      if (from.archived || to.archived)
        throw new HttpError(422, 'Un objet archivé ne reçoit plus de nouvelle relation.');
      if (!relationAutorisee(type, from.kind, to.kind))
        throw new HttpError(
          422,
          `Relation « ${(RELATIONS as Record<string, { libelle: string }>)[type]?.libelle ?? type} » non prévue de ${GRC_LABELS[from.kind as GrcKind] ?? from.kind} vers ${GRC_LABELS[to.kind as GrcKind] ?? to.kind} : choisissez une autre relation ou « Lié à ».`,
        );
      const k = surConnexion(c);
      const before =
        (
          await k
            .selectFrom('grc_links')
            .select('note')
            .where('smsi_id', '=', smsi)
            .where('source_ref', '=', source)
            .where('target_ref', '=', target)
            .where('type', '=', type)
            .forUpdate()
            .executeTakeFirst()
        )?.note ?? null;
      const r = await k
        .insertInto('grc_links')
        .values({
          smsi_id: smsi,
          source_id: source.startsWith('object:') ? source.slice(7) : null,
          source_ref: source,
          target_ref: target,
          type,
          note,
          created_by: user.username,
        })
        .onConflict((oc) => oc.columns(['smsi_id', 'source_ref', 'target_ref', 'type']).doUpdateSet({ note }))
        .returning('id')
        .executeTakeFirstOrThrow();
      await this.db.audit(
        user,
        ip,
        'grc.link.saved',
        r.id,
        { smsiId: smsi, source, target, type, previousNote: before, note },
        c,
      );
      await this.notify(c, r.id, 1, smsi, from.module, user.username);
      return r;
    }
  }
  async unlink(smsi: string, id: string, user: SessionUser, ip: string) {
    await this.access(smsi, user, true);
    return this.db.tx(async (c, k) => {
      const row = await k
        .selectFrom('grc_links')
        .select(['source_ref', 'target_ref', 'type', 'note'])
        .where('id', '=', id)
        .where('smsi_id', '=', smsi)
        .forUpdate()
        .executeTakeFirst();
      if (!row) throw new HttpError(404, 'Relation introuvable.');
      const source = await this.resolve(smsi, row.source_ref, user, c);
      await this.permission(user, source.module, 'modifier');
      if (row.source_ref.startsWith('object:')) await this.object(smsi, row.source_ref.slice(7), user, true, c);
      await k.deleteFrom('grc_links').where('id', '=', id).execute();
      await this.db.audit(user, ip, 'grc.link.deleted', id, { smsiId: smsi, ...row }, c);
      await this.notify(c, id, 1, smsi, source.module, user.username);
    }, user.username);
  }
}
