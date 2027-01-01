/* Registres, périmètres hérités et droits par ressource (ADR 0043).
   - Un registre porte un ou plusieurs périmètres ; ses éléments (actions, écarts, séries) les héritent sans copie.
   - Un droit fin (lecteur, contributeur, gestionnaire) s'attribue à un utilisateur ou à un groupe sur un registre ou sur un
     élément ; il s'ajoute aux droits de module et à l'appartenance aux périmètres, jamais à la place du contrôle serveur.
   - Un registre restreint n'est accessible que par ses droits attribués et par les administrateurs.
   - « Attribuer à » vaut rôle de contributeur (ADR 0092, lot 2) : la personne désignée sur un élément ou sur un registre, en
     personne, par son groupe ou par sa fonction, le lit et le renseigne ; elle gère ce qu'elle y a créé. */
import {
  GRC_MODULES,
  RANG_ROLE,
  Rights,
  effectivePermissions,
  DeplacementBody,
  RegistreBody,
  RegistrePerimetresBody,
  RegistreUpdate,
  registreKindOf,
  DroitBody,
  REGISTRE_LABELS,
  ROLE_LABELS,
  roleSuffit,
  type AccesSujetPage,
  type ApercuDroit,
  type AccesSujetRegistre,
  type ElementAttribue,
  type Action,
  type Besoin,
  type GrcObject,
  type ImpactDeplacement,
  type Module,
  type RegistreDto,
  type RegistreKind,
  type ResponsableRef,
  type RoleRessource,
  type StatutPlanRegistre,
  OrdreBody,
} from '@suivi/shared';
import { sql, type Expression, type ExpressionBuilder } from 'kysely';
import type { SessionUser } from '../auth.js';
import { surConnexion, type Client, type Kdb } from '../db/db.js';
import type { DB } from '../db/types.generated.js';
import { loadGrants } from '../rights.js';
import { HttpError } from '../http/errors.js';
import { COLONNES_OBJET, DEFAULT_SMSI, objets, versObjet, type Grc } from './core.js';

const MODULE: Module = 'ecarts';
/** Fiches hors des registres masqués : sans masque, tout passe (comme registre_id <> ALL d'un tableau vide). */
export function horsRegistresMasques(masques: readonly string[]) {
  return (eb: ExpressionBuilder<DB, 'grc_objects'>) =>
    masques.length
      ? eb.or([eb('registre_id', 'is', null), eb('registre_id', 'not in', [...masques])])
      : sql<boolean>`true`;
}
/** Colonnes d'un registre. Non qualifiées : aucune table jointe ici ne porte ces noms, et un INSERT ne prend pas d'alias. */
const COLONNES_REGISTRE = [
  'id',
  'kind',
  'name',
  'description',
  'reference_smsi_id as referenceId',
  'restricted',
  'archived',
  'par_defaut as parDefaut',
  'version',
  sql<string | null>`to_char(date_debut, 'YYYY-MM-DD')`.as('dateDebut'),
  sql<string | null>`to_char(date_fin, 'YYYY-MM-DD')`.as('dateFin'),
  'statut',
  'responsable',
] as const;
/** Le responsable n'est écrit que par create() et update(), après validation (RegistreBody, RegistreUpdate). */
const versRegistre = (r: Omit<RegistreRow, 'responsable'> & { responsable: unknown }): RegistreRow => ({
  ...r,
  responsable: r.responsable as ResponsableRef | null,
});
const motifIlike = (texte: string) => '%' + texte.replace(/[\\%_]/g, '\\$&') + '%';
export interface RegistreRow {
  id: string;
  kind: RegistreKind;
  name: string;
  description: string;
  referenceId: string;
  restricted: boolean;
  archived: boolean;
  parDefaut: boolean;
  version: number;
  dateDebut: string | null;
  dateFin: string | null;
  statut: StatutPlanRegistre;
  responsable: ResponsableRef | null;
}
type TypeRessource = 'registre' | 'objet';
/** Vrai si la référence de responsable `ref` (expression jsonb { type, id }) désigne le compte : en personne, par l'un de
    ses groupes ou par l'une de ses fonctions non archivées. */
export const designe = (ref: Expression<unknown>, userId: string) => sql<boolean>`COALESCE((
    (${ref}->>'type' = 'utilisateur' AND ${ref}->>'id' = ${userId})
    OR (${ref}->>'type' = 'groupe' AND EXISTS (
      SELECT 1 FROM user_groups ug WHERE ug.user_id = ${userId}::uuid AND ug.group_id::text = ${ref}->>'id'))
    OR (${ref}->>'type' = 'fonction' AND EXISTS (
      SELECT 1 FROM fonction_membres fm JOIN fonctions f ON f.id = fm.fonction_id
       WHERE NOT f.archived AND fm.user_id = ${userId}::uuid AND fm.fonction_id::text = ${ref}->>'id'))
  ), false)`;
/** Élément attribué au compte : responsable typé, ou personne de l'ancien champ `ownerId`. `data` : colonne des données. */
export const elementAttribue = (data: Expression<unknown>, userId: string) =>
  sql<boolean>`(COALESCE(${data}->>'ownerId' = ${userId}, false) OR ${designe(sql`${data}->'responsable'`, userId)})`;
/** Tâche récurrente dont l'élément est une occurrence (NULL sinon) ; ce lien n'est écrit que par le serveur. */
const SERIE_DE = sql<string | null>`CASE WHEN o.kind = 'action' THEN NULLIF(o.data->>'seriesId', '') END`;
const unique = <T>(l: readonly T[]) => [...new Set(l)];
const meilleurRole = (a: RoleRessource | null, b: RoleRessource | null): RoleRessource | null =>
  !a ? b : b && RANG_ROLE[b] > RANG_ROLE[a] ? b : a;

/** Droits d'un compte sur un ensemble de registres (et d'éléments), chargés en quelques requêtes (PERF-06, PERF-11). Les
    méthodes synchrones de `DroitsGroupes` reprennent une à une les règles de `peut`, `roleDe`, `roleDesigne`,
    `roleEffectif`, `parModule` et `estGestionnaire`, qui restent la référence pour une lecture unitaire ; le test
    `registres-droits-groupes.test.ts` vérifie que les deux chemins rendent la même chose. Valable le temps d'une requête. */
interface ContexteDroits {
  admin: boolean;
  /** Meilleur rôle attribué (en personne ou par un groupe), par ressource : `registre:<id>` ou `objet:<id>`. */
  roles: Map<string, RoleRessource>;
  /** Registres dont le champ « Attribuer à » désigne le compte. */
  designes: Set<string>;
  /** Périmètres portés par chaque registre. */
  perimetres: Map<string, string[]>;
  /** Accès aux périmètres (vide pour un administrateur, qui n'en a pas besoin). */
  acces: Map<string, { lecture: boolean; ecriture: boolean }>;
  /** Éléments : attribués au compte, créateur et registre (pour le rôle tenu de « Attribuer à »). */
  objets: Map<string, { attribue: boolean; createur: string | null; registreId: string | null }>;
}
class DroitsGroupes {
  constructor(
    private readonly user: SessionUser,
    readonly x: ContexteDroits,
  ) {}
  /** Comme `roleDe`. */
  roleDe(registreId: string, objetId: string | null): RoleRessource | null {
    const r = this.x.roles.get('registre:' + registreId) ?? null;
    return objetId ? meilleurRole(r, this.x.roles.get('objet:' + objetId) ?? null) : r;
  }
  /** Comme `designeSurRegistre`. */
  designeSurRegistre(reg: RegistreRow): boolean {
    return !!reg.responsable && this.x.designes.has(reg.id);
  }
  /** Comme `roleDesigne`. */
  roleDesigne(reg: RegistreRow, objetId: string | null, attribue: RoleRessource | null): RoleRessource | null {
    const surRegistre = this.designeSurRegistre(reg);
    if (!objetId) return surRegistre ? 'contributeur' : null;
    const ligne = this.x.objets.get(objetId);
    const o = ligne && ligne.registreId === reg.id ? ligne : undefined;
    const contributeur = surRegistre || !!o?.attribue || roleSuffit(attribue, 'contribuer');
    if (!contributeur) return null;
    return o?.createur === this.user.username ? 'gestionnaire' : surRegistre || o?.attribue ? 'contributeur' : null;
  }
  /** Comme `roleEffectif`. */
  roleEffectif(reg: RegistreRow, objetId: string | null): RoleRessource | null {
    const attribue = this.roleDe(reg.id, objetId);
    const tenu = this.roleDesigne(reg, objetId, attribue);
    if (!attribue) return tenu;
    return tenu && RANG_ROLE[tenu] > RANG_ROLE[attribue] ? tenu : attribue;
  }
  /** Comme `parModule` (compte non administrateur). */
  private parModule(reg: RegistreRow, besoin: Besoin, module: Module, action: Action | undefined): boolean {
    if (reg.restricted) return false;
    if (!this.user.rights.can(module, action ?? (besoin === 'lire' ? 'lire' : 'modifier'))) return false;
    const ids = this.x.perimetres.get(reg.id) ?? [];
    const ecriture = besoin !== 'lire';
    let accessibles = 0;
    for (const id of ids) {
      const a = this.x.acces.get(id);
      if (a && (ecriture ? a.ecriture : a.lecture)) accessibles++;
    }
    return besoin === 'lire' ? accessibles > 0 : accessibles === ids.length && ids.length > 0;
  }
  /** Comme `peut`, le module ayant été vérifié actif par l'appelant. */
  peut(reg: RegistreRow, objetId: string | null, besoin: Besoin, module: Module = MODULE, action?: Action): boolean {
    if (this.x.admin) return true;
    const attribue = this.roleDe(reg.id, objetId);
    if (roleSuffit(attribue, besoin)) return true;
    if (action !== 'administrer' && roleSuffit(this.roleDesigne(reg, objetId, attribue), besoin)) return true;
    return this.parModule(reg, besoin, module, action);
  }
  /** Comme `estGestionnaire`. */
  estGestionnaire(reg: RegistreRow): boolean {
    return this.x.admin || roleSuffit(this.roleDe(reg.id, null), 'gerer');
  }
}

export class GrcRegistres {
  constructor(private readonly g: Grc) {}
  /** Kysely sur la transaction de l'appelant, sinon sur le pool. */
  private k(c?: Client): Kdb {
    return c ? surConnexion(c) : this.g.db.k;
  }
  private registres(c?: Client) {
    return this.k(c).selectFrom('registres as r').select(COLONNES_REGISTRE);
  }

  /* ----------------------------------------------------------------------------------------------- lecture brute */
  async brut(id: string, c?: Client, lock = false): Promise<RegistreRow | null> {
    const r = await this.registres(c)
      .where('r.id', '=', id)
      .$if(lock, (q) => q.forUpdate())
      .executeTakeFirst();
    return r ? versRegistre(r) : null;
  }
  /** Registres par identifiant, en une requête (sans contrôle d'accès). */
  async parIds(ids: readonly string[], c?: Client): Promise<Map<string, RegistreRow>> {
    if (!ids.length) return new Map();
    const lignes = await this.registres(c).where('r.id', 'in', unique(ids)).execute();
    return new Map(lignes.map((r) => [r.id, versRegistre(r)]));
  }
  async perimetresIds(id: string, c?: Client): Promise<string[]> {
    return (
      await this.k(c)
        .selectFrom('registre_perimetres')
        .select('smsi_id as id')
        .where('registre_id', '=', id)
        .orderBy('smsi_id')
        .execute()
    ).map((r) => r.id);
  }

  /* -------------------------------------------------------------------------------------------- droits effectifs */
  /** Rôle le plus élevé attribué à l'utilisateur, directement ou par un groupe, sur le registre ou sur l'élément. Un rôle
      attribué sur une tâche récurrente vaut pour ses occurrences, déjà créées ou à venir (ADR 0123). */
  async roleDe(
    user: SessionUser,
    registreId: string,
    objetId: string | null,
    c?: Client,
  ): Promise<RoleRessource | null> {
    const r = await this.k(c)
      .selectFrom('droits_ressources as d')
      .select('d.role')
      .where((eb) =>
        eb.or([
          eb.and([eb('d.resource_type', '=', 'registre'), eb('d.resource_id', '=', registreId)]),
          ...(objetId
            ? [
                eb.and([
                  eb('d.resource_type', '=', 'objet'),
                  eb.or([
                    eb('d.resource_id', '=', objetId),
                    sql<boolean>`d.resource_id::text = (SELECT ${SERIE_DE} FROM grc_objects o WHERE o.id = ${objetId})`,
                  ]),
                ]),
              ]
            : []),
        ]),
      )
      .where((eb) =>
        eb.or([
          eb.and([eb('d.subject_type', '=', 'utilisateur'), eb('d.subject_id', '=', user.id)]),
          eb.and([
            eb('d.subject_type', '=', 'groupe'),
            eb('d.subject_id', 'in', eb.selectFrom('user_groups').select('group_id').where('user_id', '=', user.id)),
          ]),
        ]),
      )
      .execute();
    let meilleur: RoleRessource | null = null;
    for (const { role } of r) if (!meilleur || RANG_ROLE[role] > RANG_ROLE[meilleur]) meilleur = role;
    return meilleur;
  }
  /** Le registre est attribué au compte (champ « Attribuer à » du registre) : il le lit, le renseigne et y crée. */
  async designeSurRegistre(user: SessionUser, reg: RegistreRow, c?: Client): Promise<boolean> {
    if (!reg.responsable) return false;
    const r = await this.k(c)
      .selectFrom('registres as r')
      .select(designe(sql.ref('r.responsable'), user.id).as('ok'))
      .where('r.id', '=', reg.id)
      .executeTakeFirst();
    return !!r?.ok;
  }
  /** Rôle tenu de « Attribuer à » (ADR 0092, lot 2), sans aucune ligne de droit :
      - contributeur du registre ou de l'élément attribué au compte (en personne, par un groupe ou par une fonction) ;
      - gestionnaire de l'élément que le compte a créé, tant qu'il reste contributeur du registre ou de l'élément.
      `attribue` est le rôle déjà donné par un droit attribué (un contributeur attribué gère aussi ce qu'il a créé). */
  async roleDesigne(
    user: SessionUser,
    reg: RegistreRow,
    objetId: string | null,
    c?: Client,
    attribue: RoleRessource | null = null,
  ): Promise<RoleRessource | null> {
    const surRegistre = await this.designeSurRegistre(user, reg, c);
    if (!objetId) return surRegistre ? 'contributeur' : null;
    const o = await this.k(c)
      .selectFrom('grc_objects as o')
      .select([elementAttribue(sql.ref('o.data'), user.id).as('attribue'), 'o.created_by as createur'])
      .where('o.id', '=', objetId)
      .where('o.registre_id', '=', reg.id)
      .executeTakeFirst();
    const contributeur = surRegistre || !!o?.attribue || roleSuffit(attribue, 'contribuer');
    if (!contributeur) return null;
    return o?.createur === user.username ? 'gestionnaire' : surRegistre || o?.attribue ? 'contributeur' : null;
  }
  /** Rôle effectif : le plus élevé entre le droit attribué et le rôle tenu de « Attribuer à ». */
  async roleEffectif(
    user: SessionUser,
    reg: RegistreRow,
    objetId: string | null,
    c?: Client,
  ): Promise<RoleRessource | null> {
    const attribue = await this.roleDe(user, reg.id, objetId, c);
    const tenu = await this.roleDesigne(user, reg, objetId, c, attribue);
    if (!attribue) return tenu;
    return tenu && RANG_ROLE[tenu] > RANG_ROLE[attribue] ? tenu : attribue;
  }
  /** Accès par les droits de module et l'appartenance aux périmètres : lecture si un périmètre au moins est accessible,
      modification seulement si tous le sont en écriture (un registre multi-périmètre n'est pas modifiable depuis un seul). */
  private async parModule(
    user: SessionUser,
    reg: RegistreRow,
    besoin: Besoin,
    module: Module,
    action: Action | undefined,
    c?: Client,
  ): Promise<boolean> {
    if (reg.restricted) return false;
    if (!user.rights.can(module, action ?? (besoin === 'lire' ? 'lire' : 'modifier'))) return false;
    const ids = await this.perimetresIds(reg.id, c);
    const ecriture = besoin !== 'lire';
    let accessibles = 0;
    for (const id of ids) {
      try {
        await this.g.access(id, user, ecriture, c);
        accessibles++;
      } catch {
        /* périmètre non accessible */
      }
    }
    return besoin === 'lire' ? accessibles > 0 : accessibles === ids.length && ids.length > 0;
  }
  async peut(
    user: SessionUser,
    reg: RegistreRow,
    objetId: string | null,
    besoin: Besoin,
    c?: Client,
    module: Module = MODULE,
    action?: Action,
  ): Promise<boolean> {
    await this.g.modules.assert(module);
    if (await this.g.isAdmin(user, c)) return true;
    const attribue = await this.roleDe(user, reg.id, objetId, c);
    if (roleSuffit(attribue, besoin)) return true;
    // « Attribuer à » ne donne jamais l'autorité d'attribuer des droits (action « administrer », ADR 0067).
    if (action !== 'administrer' && roleSuffit(await this.roleDesigne(user, reg, objetId, c, attribue), besoin))
      return true;
    return this.parModule(user, reg, besoin, module, action, c);
  }
  /** Autorité d'attribuer sur un registre qui ne repose pas sur le rôle de gestionnaire donné automatiquement à son créateur :
      administrateur, droit d'administrer le module, ou rôle de gestionnaire attribué par quelqu'un d'autre. */
  private async attributionAttribuee(
    user: SessionUser,
    reg: RegistreRow,
    module: Module,
    c?: Client,
  ): Promise<boolean> {
    if (await this.g.isAdmin(user, c)) return true;
    const attribue = await this.k(c)
      .selectFrom('droits_ressources as d')
      .select('d.id')
      .where('d.resource_type', '=', 'registre')
      .where('d.resource_id', '=', reg.id)
      .where('d.role', '=', 'gestionnaire')
      // Le rôle donné automatiquement au créateur est inscrit par lui-même : un rôle qu'on s'est donné ne compte pas.
      .where((eb) =>
        eb.not(
          eb.and([
            eb('d.subject_type', '=', 'utilisateur'),
            eb('d.subject_id', '=', user.id),
            eb('d.granted_by', '=', user.username),
          ]),
        ),
      )
      .where((eb) =>
        eb.or([
          eb.and([eb('d.subject_type', '=', 'utilisateur'), eb('d.subject_id', '=', user.id)]),
          eb.and([
            eb('d.subject_type', '=', 'groupe'),
            eb('d.subject_id', 'in', eb.selectFrom('user_groups').select('group_id').where('user_id', '=', user.id)),
          ]),
        ]),
      )
      .executeTakeFirst();
    if (attribue) return true;
    return this.parModule(user, reg, 'gerer', module, 'administrer', c);
  }
  /** 404 si l'utilisateur ne peut même pas lire (aucune fuite d'existence) ; 403 s'il lit mais ne peut pas plus. */
  async exiger(
    user: SessionUser,
    reg: RegistreRow,
    objetId: string | null,
    besoin: Besoin,
    c?: Client,
    module: Module = MODULE,
    action?: Action,
  ) {
    if (await this.peut(user, reg, objetId, besoin, c, module, action)) return;
    if (besoin !== 'lire' && (await this.peut(user, reg, objetId, 'lire', c, module))) {
      const role = await this.roleEffectif(user, reg, objetId, c);
      throw new HttpError(
        403,
        role
          ? `Votre rôle de ${ROLE_LABELS[role].toLowerCase()} ne permet pas cette opération.`
          : 'Votre accès à ce registre ne permet pas cette opération.',
      );
    }
    throw new HttpError(404, 'Registre ou élément introuvable ou non accessible.');
  }
  /** Autorisation d'un élément rattaché à un registre. `action` précise le droit de module de l'ancien chemin
      (par exemple « supprimer » pour l'archivage). */
  async exigerElement(user: SessionUser, o: GrcObject, besoin: Besoin, c?: Client, action?: Action) {
    const reg = o.registreId ? await this.brut(o.registreId, c) : null;
    if (!reg) throw new HttpError(404, 'Objet introuvable.');
    await this.exiger(user, reg, o.id, besoin, c, GRC_MODULES[o.kind], action);
    return reg;
  }
  /** Accès effectif de l'utilisateur à un élément (toutes origines confondues), pour adapter l'écran : 404 s'il ne peut pas
      lire. L'API refuse de toute façon ce qui dépasse ces droits. */
  async accesElement(id: string, user: SessionUser) {
    const o = await objets(this.k()).where('id', '=', id).executeTakeFirst();
    const reg = o?.registreId ? await this.brut(o.registreId) : null;
    if (!o || !reg) throw new HttpError(404, 'Élément introuvable ou non accessible.');
    const obj = versObjet(o);
    const module = GRC_MODULES[obj.kind];
    const peut = {
      lire: await this.peut(user, reg, id, 'lire', undefined, module),
      contribuer: await this.peut(user, reg, id, 'contribuer', undefined, module),
      gerer: await this.peut(user, reg, id, 'gerer', undefined, module),
    };
    if (!peut.lire) throw new HttpError(404, 'Élément introuvable ou non accessible.');
    const peutAttribuer = await this.peut(user, reg, id, 'gerer', undefined, module, 'administrer');
    return { registreId: reg.id, role: await this.roleEffectif(user, reg, id), peut, peutAttribuer };
  }
  /** Registres restreints d'un périmètre que l'utilisateur ne peut pas lire : leurs éléments sont masqués des listes. */
  async inaccessibles(user: SessionUser, smsi: string, c?: Client): Promise<string[]> {
    if (await this.g.isAdmin(user, c)) return [];
    const r = await this.registres(c)
      .where('r.reference_smsi_id', '=', smsi)
      .where('r.restricted', '=', true)
      .execute();
    const masques: string[] = [];
    for (const reg of r.map(versRegistre)) if (!(await this.peut(user, reg, null, 'lire', c))) masques.push(reg.id);
    return masques;
  }

  /** Registres lisibles qui portent ce périmètre sans en être la référence (registre multi-périmètre) : leurs éléments
      apparaissent aussi dans les vues de ce périmètre, sans doublon ni copie. Un registre archivé ou illisible n'y figure pas. */
  async partagesLisibles(user: SessionUser, smsi: string, c?: Client): Promise<string[]> {
    const r = await this.registres(c)
      .innerJoin('registre_perimetres as p', 'p.registre_id', 'r.id')
      .where('p.smsi_id', '=', smsi)
      .where('r.reference_smsi_id', '<>', smsi)
      .where('r.archived', '=', false)
      .execute();
    const ids: string[] = [];
    for (const reg of r.map(versRegistre)) if (await this.peut(user, reg, null, 'lire', c)) ids.push(reg.id);
    return ids;
  }

  /** Tous les registres restreints que l'utilisateur ne peut pas lire, quel que soit leur périmètre de référence : leurs
      éléments ne comptent dans aucun compteur qu'il consulte. */
  async inaccessiblesPartout(user: SessionUser, c?: Client): Promise<string[]> {
    if (await this.g.isAdmin(user, c)) return [];
    const r = await this.registres(c).where('r.restricted', '=', true).execute();
    const masques: string[] = [];
    for (const reg of r.map(versRegistre)) if (!(await this.peut(user, reg, null, 'lire', c))) masques.push(reg.id);
    return masques;
  }

  private readonly cacheEvenements = new Map<string, { registreId: string | null; restreint: boolean; a: number }>();
  /** Un événement temps réel concernant un élément (ou un registre) ne part que vers qui peut lire le registre concerné : un
      registre restreint ne laisse filtrer ni l'identifiant ni la version de ses éléments. Le registre d'un identifiant est
      mis en cache quelques secondes ; seuls les registres restreints coûtent un contrôle de droits. */
  async lisiblePourEvenement(user: SessionUser, id: string): Promise<boolean> {
    if (!/^[0-9a-f-]{36}$/.test(id)) return true;
    let m = this.cacheEvenements.get(id);
    if (!m || Date.now() - m.a > 5000) {
      const k = this.k();
      const r = await k
        .selectFrom('grc_objects as g')
        .innerJoin('registres as r', 'r.id', 'g.registre_id')
        .select(['r.id as registreId', 'r.restricted as restreint'])
        .where('g.id', '=', id)
        .unionAll(
          k
            .selectFrom('registres as r')
            .select(['r.id as registreId', 'r.restricted as restreint'])
            .where('r.id', '=', id),
        )
        .executeTakeFirst();
      m = { registreId: r?.registreId ?? null, restreint: !!r?.restreint, a: Date.now() };
      if (this.cacheEvenements.size > 2000) this.cacheEvenements.clear();
      this.cacheEvenements.set(id, m);
    }
    if (!m.restreint || !m.registreId) return true;
    const reg = await this.brut(m.registreId);
    return !reg || (await this.peut(user, reg, null, 'lire'));
  }

  /* --------------------------------------------------------------------------------------------- droits groupés */
  /** Droits du compte sur ces registres et ces éléments, en quelques requêtes quel que soit leur nombre (PERF-06, PERF-11).
      Mêmes règles que `peut` et `roleEffectif`, qui restent la référence pour une ressource seule. Le module n'est pas
      vérifié ici : l'appelant le fait (`modules.assert`) avant d'interroger le résultat. */
  async droitsGroupes(
    user: SessionUser,
    regs: readonly RegistreRow[],
    objetIds: readonly string[] = [],
    c?: Client,
  ): Promise<DroitsGroupes> {
    const k = this.k(c);
    const admin = await this.g.isAdmin(user, c);
    const regIds = unique(regs.map((r) => r.id));
    const objIds = unique(objetIds);
    const x: ContexteDroits = {
      admin,
      roles: new Map(),
      designes: new Set(),
      perimetres: new Map(),
      acces: new Map(),
      objets: new Map(),
    };
    if (!regIds.length) return new DroitsGroupes(user, x);
    // Occurrences demandées, par tâche récurrente : le rôle attribué sur la tâche vaut pour elles, comme dans roleDe.
    const occurrences = new Map<string, string[]>();
    if (objIds.length)
      for (const o of await k
        .selectFrom('grc_objects as o')
        .select(['o.id', SERIE_DE.as('serie')])
        .where('o.id', 'in', objIds)
        .execute())
        if (o.serie) occurrences.set(o.serie, [...(occurrences.get(o.serie) ?? []), o.id]);
    const ressources = unique([...objIds, ...occurrences.keys()]);
    // Rôles attribués, même filtre que roleDe (en personne ou par un groupe), sur les registres et les éléments demandés.
    const droits = await k
      .selectFrom('droits_ressources as d')
      .select(['d.resource_type as type', 'd.resource_id as id', 'd.role'])
      .where((eb) =>
        eb.or([
          eb.and([eb('d.resource_type', '=', 'registre'), eb('d.resource_id', 'in', regIds)]),
          ...(ressources.length
            ? [eb.and([eb('d.resource_type', '=', 'objet'), eb('d.resource_id', 'in', ressources)])]
            : []),
        ]),
      )
      .where((eb) =>
        eb.or([
          eb.and([eb('d.subject_type', '=', 'utilisateur'), eb('d.subject_id', '=', user.id)]),
          eb.and([
            eb('d.subject_type', '=', 'groupe'),
            eb('d.subject_id', 'in', eb.selectFrom('user_groups').select('group_id').where('user_id', '=', user.id)),
          ]),
        ]),
      )
      .execute();
    for (const d of droits)
      for (const id of d.type === 'objet' ? [d.id, ...(occurrences.get(d.id) ?? [])] : [d.id]) {
        const cle = d.type + ':' + id;
        x.roles.set(cle, meilleurRole(x.roles.get(cle) ?? null, d.role)!);
      }
    // « Attribuer à » des registres qui ont un responsable (designeSurRegistre).
    const avecResponsable = regs.filter((r) => r.responsable).map((r) => r.id);
    if (avecResponsable.length)
      for (const r of await k
        .selectFrom('registres as r')
        .select(['r.id', designe(sql.ref('r.responsable'), user.id).as('ok')])
        .where('r.id', 'in', unique(avecResponsable))
        .execute())
        if (r.ok) x.designes.add(r.id);
    for (const p of await k
      .selectFrom('registre_perimetres')
      .select(['registre_id as registreId', 'smsi_id as id'])
      .where('registre_id', 'in', regIds)
      .orderBy('registre_id')
      .orderBy('smsi_id')
      .execute()) {
      const l = x.perimetres.get(p.registreId);
      if (l) l.push(p.id);
      else x.perimetres.set(p.registreId, [p.id]);
    }
    if (!admin) {
      x.acces = await this.g.accesPerimetres([...x.perimetres.values()].flat(), user, false, c);
      // Éléments : attribués au compte et créateur (roleDesigne), pour les seuls éléments demandés.
      if (objIds.length)
        for (const o of await k
          .selectFrom('grc_objects as o')
          .select([
            'o.id',
            'o.registre_id as registreId',
            'o.created_by as createur',
            elementAttribue(sql.ref('o.data'), user.id).as('attribue'),
          ])
          .where('o.id', 'in', objIds)
          .execute())
          x.objets.set(o.id, { attribue: !!o.attribue, createur: o.createur, registreId: o.registreId });
    }
    return new DroitsGroupes(user, x);
  }
  /** Descriptions de plusieurs registres déjà lisibles, composées à partir des droits groupés : même résultat que `dto`
      pour chacun, en un nombre de requêtes indépendant du nombre de registres. */
  private async dtoGroupe(regs: readonly RegistreRow[], droits: DroitsGroupes, c?: Client): Promise<RegistreDto[]> {
    if (!regs.length) return [];
    const k = this.k(c);
    const { admin, perimetres, acces } = droits.x;
    const tous = unique([...perimetres.values()].flat());
    const noms = new Map(
      (tous.length
        ? await k.selectFrom('grc_smsis').select(['id', 'name']).where('id', 'in', tous).orderBy('id').execute()
        : []
      ).map((p) => [p.id, p]),
    );
    const ids = unique(regs.map((r) => r.id));
    const comptes = new Map(
      (
        await k
          .selectFrom('grc_objects')
          .select([
            'registre_id as id',
            sql<number>`count(*)::int`.as('elements'),
            sql<number>`count(*) FILTER (WHERE kind = 'action')::int`.as('total'),
            sql<number>`count(*) FILTER (WHERE kind = 'action' AND data->>'status' = 'done')::int`.as('terminees'),
          ])
          .where('registre_id', 'in', ids)
          .where('archived', '=', false)
          .groupBy('registre_id')
          .execute()
      ).map((r) => [r.id, r]),
    );
    return regs.map((reg) => {
      const pids = perimetres.get(reg.id) ?? [];
      // Même ordre que dto : par nom (comparaison française), à nom égal par identifiant.
      const visibles = pids
        .flatMap((id) => {
          const p = noms.get(id);
          return p ? [p] : [];
        })
        .sort((a, b) => a.name.localeCompare(b.name, 'fr'))
        .filter((p) => admin || !!acces.get(p.id)?.lecture)
        .map((p) => ({ id: p.id, name: p.name }));
      const peut = {
        lire: droits.peut(reg, null, 'lire'),
        contribuer: droits.peut(reg, null, 'contribuer'),
        gerer: droits.peut(reg, null, 'gerer'),
      };
      const n = comptes.get(reg.id);
      return {
        id: reg.id,
        kind: reg.kind,
        name: reg.name,
        description: reg.description,
        referenceId: reg.referenceId,
        restreint: reg.restricted,
        archived: reg.archived,
        parDefaut: reg.parDefaut,
        version: reg.version,
        dateDebut: reg.dateDebut,
        dateFin: reg.dateFin,
        statut: reg.statut,
        responsable: reg.responsable,
        avancement: { total: n?.total ?? 0, terminees: n?.terminees ?? 0 },
        perimetres: visibles,
        autresPerimetres: pids.length - visibles.length,
        role: droits.roleEffectif(reg, null),
        peut,
        peutAttribuer: droits.peut(reg, null, 'gerer', MODULE, 'administrer'),
        peutArchiver: droits.estGestionnaire(reg),
        peutCreer: !reg.archived && (peut.gerer || droits.designeSurRegistre(reg)),
        elements: n?.elements ?? 0,
      };
    });
  }

  /* ----------------------------------------------------------------------------------------------------- registre */
  async dto(user: SessionUser, reg: RegistreRow, c?: Client): Promise<RegistreDto> {
    const admin = await this.g.isAdmin(user, c);
    const ids = await this.perimetresIds(reg.id, c);
    const k = this.k(c);
    const noms = ids.length
      ? await k.selectFrom('grc_smsis').select(['id', 'name']).where('id', 'in', ids).orderBy('id').execute()
      : [];
    const visibles: { id: string; name: string }[] = [];
    for (const p of noms.sort((a, b) => a.name.localeCompare(b.name, 'fr'))) {
      if (admin) {
        visibles.push(p);
        continue;
      }
      try {
        await this.g.access(p.id, user, false, c);
        visibles.push(p);
      } catch {
        /* non nommé : voir autresPerimetres */
      }
    }
    const peut = {
      lire: await this.peut(user, reg, null, 'lire', c),
      contribuer: await this.peut(user, reg, null, 'contribuer', c),
      gerer: await this.peut(user, reg, null, 'gerer', c),
    };
    const peutAttribuer = await this.peut(user, reg, null, 'gerer', c, MODULE, 'administrer');
    const peutArchiver = await this.estGestionnaire(user, reg, c);
    const { elements } = await k
      .selectFrom('grc_objects')
      .select(sql<number>`count(*)::int`.as('elements'))
      .where('registre_id', '=', reg.id)
      .where('archived', '=', false)
      .executeTakeFirstOrThrow();
    const avancement = await k
      .selectFrom('grc_objects')
      .select([
        sql<number>`count(*)::int`.as('total'),
        sql<number>`count(*) FILTER (WHERE data->>'status' = 'done')::int`.as('terminees'),
      ])
      .where('registre_id', '=', reg.id)
      .where('archived', '=', false)
      .where('kind', '=', 'action')
      .executeTakeFirstOrThrow();
    return {
      id: reg.id,
      kind: reg.kind,
      name: reg.name,
      description: reg.description,
      referenceId: reg.referenceId,
      restreint: reg.restricted,
      archived: reg.archived,
      parDefaut: reg.parDefaut,
      version: reg.version,
      dateDebut: reg.dateDebut,
      dateFin: reg.dateFin,
      statut: reg.statut,
      responsable: reg.responsable,
      avancement,
      perimetres: visibles,
      autresPerimetres: ids.length - visibles.length,
      role: await this.roleEffectif(user, reg, null, c),
      peut,
      peutAttribuer,
      peutArchiver,
      peutCreer: !reg.archived && (peut.gerer || (await this.designeSurRegistre(user, reg, c))),
      elements,
    };
  }
  /** « Ce que je dois alimenter » (ADR 0092, lot 2) : éléments non archivés attribués au compte (en personne, par un groupe
      ou par une fonction) et éléments des registres qui lui sont attribués, par échéance. Chaque ligne repasse par le
      contrôle d'accès ; un module désactivé ou un élément devenu illisible est simplement omis. */
  async mesElements(user: SessionUser, search: string, offset: number) {
    const rows = await this.lignesMesElements(user, search, offset);
    const items: ElementAttribue[] = [];
    const page = rows.slice(0, 50);
    const nextOffset = rows.length > 50 ? offset + 50 : null;
    if (!page.length) return { items, nextOffset };
    // Éléments, registres et droits de la page chargés ensemble (PERF-11) ; mêmes règles que `peut` élément par élément.
    const k = this.k();
    const lignes = new Map(
      (
        await objets(k)
          .where(
            'id',
            'in',
            page.map((r) => r.id),
          )
          .execute()
      ).map((l) => [l.id, l]),
    );
    const regs = await this.parIds(page.map((r) => r.rId));
    const droits = await this.droitsGroupes(
      user,
      [...regs.values()],
      page.map((r) => r.id),
    );
    const actifs = new Map<Module, boolean>();
    for (const { id, rId, rName, rKind } of page) {
      const ligne = lignes.get(id);
      const reg = regs.get(rId);
      if (!ligne || !reg) continue;
      const element = versObjet(ligne);
      const module = GRC_MODULES[element.kind];
      let actif = actifs.get(module);
      if (actif === undefined) {
        try {
          await this.g.modules.assert(module);
          actif = true;
        } catch {
          /* module désactivé : l'élément n'est pas proposé */
          actif = false;
        }
        actifs.set(module, actif);
      }
      if (!actif || !droits.peut(reg, element.id, 'lire', module)) continue;
      items.push({
        element,
        registre: { id: rId, name: rName, kind: rKind as RegistreKind },
        peut: {
          contribuer: droits.peut(reg, element.id, 'contribuer', module),
          gerer: droits.peut(reg, element.id, 'gerer', module),
        },
      });
    }
    return { items, nextOffset };
  }
  /** Candidats de « Ce que je dois alimenter », avant le contrôle d'accès : 51 lignes au plus (la 51e signale une page
      suivante), par échéance puis identifiant. */
  async lignesMesElements(user: SessionUser, search: string, offset: number) {
    return this.k()
      .selectFrom('grc_objects as o')
      .innerJoin('registres as r', 'r.id', 'o.registre_id')
      .select(['o.id', 'r.id as rId', 'r.name as rName', 'r.kind as rKind'])
      .where('o.archived', '=', false)
      .where('o.name', 'ilike', motifIlike(search))
      .where((eb) => eb.or([elementAttribue(sql.ref('o.data'), user.id), designe(sql.ref('r.responsable'), user.id)]))
      .orderBy(sql`o.data->>'dueAt'`, (ob) => ob.asc().nullsLast())
      .orderBy('o.id')
      .limit(51)
      .offset(offset)
      .execute();
  }
  /** Registres de la liste, avant tout contrôle de droits (filtres et ordre de `list`). */
  async lignesListe(filtre: { perimetre?: string; kind?: RegistreKind; archives?: boolean } = {}) {
    const rows = await this.registres()
      .$if(!!filtre.kind, (q) => q.where('r.kind', '=', filtre.kind!))
      .$if(!filtre.archives, (q) => q.where('r.archived', '=', false))
      .$if(!!filtre.perimetre, (q) =>
        q.where(({ exists, selectFrom }) =>
          exists(
            selectFrom('registre_perimetres as p')
              .select('p.registre_id')
              .whereRef('p.registre_id', '=', 'r.id')
              .where('p.smsi_id', '=', filtre.perimetre!),
          ),
        ),
      )
      .orderBy('r.kind')
      .orderBy('r.name')
      .orderBy('r.id')
      .execute();
    return rows.map(versRegistre);
  }
  /** Registres lisibles, décrits comme par `get` : droits et descriptions calculés pour toute la liste en quelques requêtes
      (PERF-06), avec les règles de `peut` et de `dto`. */
  async list(user: SessionUser, filtre: { perimetre?: string; kind?: RegistreKind; archives?: boolean } = {}) {
    const rows = await this.lignesListe(filtre);
    if (!rows.length) return [];
    await this.g.modules.assert(MODULE);
    const droits = await this.droitsGroupes(user, rows);
    return this.dtoGroupe(
      rows.filter((reg) => droits.peut(reg, null, 'lire')),
      droits,
    );
  }
  async get(id: string, user: SessionUser, c?: Client) {
    const reg = await this.brut(id, c);
    if (!reg || !(await this.peut(user, reg, null, 'lire', c)))
      throw new HttpError(404, 'Registre introuvable ou non accessible.');
    return this.dto(user, reg, c);
  }

  /** Registre par défaut d'une famille pour un périmètre : accueille les éléments créés sans registre choisi. */
  async defautPour(c: Client, smsi: string, kind: RegistreKind): Promise<string> {
    const k = surConnexion(c);
    const parDefaut = () =>
      k
        .selectFrom('registres')
        .select('id')
        .where('kind', '=', kind)
        .where('reference_smsi_id', '=', smsi)
        .where('par_defaut', '=', true);
    const existant = await parDefaut().executeTakeFirst();
    if (existant) return existant.id;
    const s = await k.selectFrom('grc_smsis').select(['id', 'name']).where('id', '=', smsi).executeTakeFirst();
    if (!s) throw new HttpError(404, 'Périmètre introuvable.');
    const nom = `${REGISTRE_LABELS[kind]} — ${s.id === DEFAULT_SMSI ? 'Pilotage commun' : s.name}`;
    // Index unique partiel (un registre par défaut par famille et périmètre) : le prédicat de l'index est repris tel quel.
    const cree = await k
      .insertInto('registres')
      .values({
        kind,
        name: nom.slice(0, 200),
        reference_smsi_id: smsi,
        par_defaut: true,
        created_by: 'système',
        updated_by: 'système',
      })
      .onConflict((oc) =>
        oc
          .columns(['kind', 'reference_smsi_id'])
          .where(sql<boolean>`par_defaut`)
          .doNothing(),
      )
      .returning('id')
      .executeTakeFirst();
    if (!cree) return (await parDefaut().executeTakeFirstOrThrow()).id;
    await k.insertInto('registre_perimetres').values({ registre_id: cree.id, smsi_id: smsi }).execute();
    return cree.id;
  }

  /** Dates et statut : réservés aux plans d'actions. Le responsable (« Attribuer à »), ouvert à toutes les familles, doit
      exister et compter une personne active. */
  private async champsPlan(
    kind: RegistreKind,
    smsi: string,
    v: {
      dateDebut: string | null;
      dateFin: string | null;
      statut: StatutPlanRegistre;
      responsable: ResponsableRef | null;
    },
    c: Client,
  ) {
    if (kind !== 'plan_actions' && (v.dateDebut || v.dateFin || v.statut !== 'prevu'))
      throw new HttpError(422, 'Dates et statut ne concernent que les plans d’actions.');
    // Tout registre peut être attribué (ADR 0092, lot 2) : la personne, le groupe ou la fonction y contribue et y crée.
    if (v.responsable) await this.g.annuaires.resoudre(smsi, v.responsable, c);
    return v;
  }

  async create(input: RegistreBody, user: SessionUser, ip: string) {
    const b = RegistreBody.parse(input);
    await this.g.modules.assert(MODULE);
    const ids = unique([b.referenceId, ...b.perimetres]);
    return this.g.db.tx(async (c, k) => {
      const connus = (await k.selectFrom('grc_smsis').select('id').where('id', 'in', ids).execute()).length;
      if (connus !== ids.length) throw new HttpError(422, 'Périmètre inconnu.');
      if (!(await this.g.isAdmin(user, c))) {
        if (!user.rights.can(MODULE, 'modifier')) throw new HttpError(403, 'Droit requis : ecarts:modifier');
        for (const id of ids) await this.g.access(id, user, true, c);
      }
      const plan = await this.champsPlan(b.kind, b.referenceId, b, c);
      const reg = versRegistre(
        await k
          .insertInto('registres')
          .values({
            kind: b.kind,
            name: b.name,
            description: b.description,
            reference_smsi_id: b.referenceId,
            restricted: b.restreint,
            created_by: user.username,
            updated_by: user.username,
            date_debut: plan.dateDebut,
            date_fin: plan.dateFin,
            statut: plan.statut,
            responsable: plan.responsable ? JSON.stringify(plan.responsable) : null,
          })
          .returning(COLONNES_REGISTRE)
          .executeTakeFirstOrThrow(),
      );
      for (const id of ids)
        await k.insertInto('registre_perimetres').values({ registre_id: reg.id, smsi_id: id }).execute();
      // Le créateur garde la gestion du registre même si ses droits de module changent ensuite.
      await k
        .insertInto('droits_ressources')
        .values({
          resource_type: 'registre',
          resource_id: reg.id,
          subject_type: 'utilisateur',
          subject_id: user.id,
          role: 'gestionnaire',
          granted_by: user.username,
        })
        .execute();
      await this.g.db.audit(user, ip, 'registre.created', reg.id, { kind: b.kind, perimetres: ids }, c);
      await this.g.notify(c, reg.id, reg.version, reg.referenceId, MODULE, user.username);
      return this.dto(user, reg, c);
    }, user.username);
  }
  async update(id: string, input: RegistreUpdate, expected: number, user: SessionUser, ip: string) {
    const b = RegistreUpdate.parse(input);
    return this.g.db.tx(async (c, k) => {
      const reg = await this.brut(id, c, true);
      if (!reg) throw new HttpError(404, 'Registre introuvable ou non accessible.');
      await this.exiger(user, reg, null, 'gerer', c);
      // Passer un registre en « restreint » (ou l'ouvrir) est une décision d'administration du module.
      if (b.restreint !== undefined && b.restreint !== reg.restricted)
        await this.exiger(user, reg, null, 'gerer', c, MODULE, 'administrer');
      if (reg.archived) throw new HttpError(409, 'Registre archivé.');
      if (reg.version !== expected) throw new HttpError(412, 'Le registre a changé. Rechargez avant de confirmer.');
      const plan = await this.champsPlan(
        reg.kind,
        reg.referenceId,
        {
          dateDebut: b.dateDebut === undefined ? reg.dateDebut : b.dateDebut,
          dateFin: b.dateFin === undefined ? reg.dateFin : b.dateFin,
          statut: b.statut ?? reg.statut,
          responsable: b.responsable === undefined ? reg.responsable : b.responsable,
        },
        c,
      );
      if (plan.dateDebut && plan.dateFin && plan.dateDebut > plan.dateFin)
        throw new HttpError(422, 'La date de fin ne peut pas précéder la date de début.');
      const nouveau = await this.ecrire(k, id, user.username, {
        name: b.name,
        description: b.description,
        restricted: b.restreint,
        date_debut: plan.dateDebut,
        date_fin: plan.dateFin,
        statut: plan.statut,
        responsable: plan.responsable ? JSON.stringify(plan.responsable) : null,
      });
      await this.g.db.audit(
        user,
        ip,
        'registre.updated',
        id,
        { version: nouveau.version, restreint: b.restreint, statut: plan.statut },
        c,
      );
      await this.g.notify(c, id, nouveau.version, nouveau.referenceId, MODULE, user.username);
      return this.dto(user, nouveau, c);
    }, user.username);
  }

  /** Nouvelle version d'un registre (champs donnés, version, auteur et date), relue avec ses colonnes. */
  private async ecrire(
    k: Kdb,
    id: string,
    auteur: string,
    champs: {
      name?: string;
      description?: string;
      restricted?: boolean;
      archived?: boolean;
      date_debut?: string | null;
      date_fin?: string | null;
      statut?: StatutPlanRegistre;
      responsable?: string | null;
    } = {},
  ): Promise<RegistreRow> {
    return versRegistre(
      await k
        .updateTable('registres')
        .set((eb) => ({ ...champs, version: eb('version', '+', 1), updated_by: auteur, updated_at: sql<Date>`now()` }))
        .where('id', '=', id)
        .returning(COLONNES_REGISTRE)
        .executeTakeFirstOrThrow(),
    );
  }
  /** Ordre des actions d'un plan : commande atomique (droit de gestion, `If-Match`) ; les actions citées prennent le rang de
      leur position, les autres passent après. */
  async ordonner(id: string, input: OrdreBody, expected: number, user: SessionUser, ip: string) {
    const b = OrdreBody.parse(input);
    return this.g.db.tx(async (c, k) => {
      const reg = await this.brut(id, c, true);
      if (!reg) throw new HttpError(404, 'Registre introuvable ou non accessible.');
      await this.exiger(user, reg, null, 'gerer', c);
      if (reg.archived) throw new HttpError(409, 'Registre archivé.');
      if (reg.kind !== 'plan_actions') throw new HttpError(422, 'Seuls les plans d’actions ont des actions ordonnées.');
      if (reg.version !== expected) throw new HttpError(412, 'Le registre a changé. Rechargez avant de confirmer.');
      const ids = unique(b.ids);
      if (ids.length !== b.ids.length) throw new HttpError(422, 'Une action est citée deux fois.');
      const connues = ids.length
        ? (
            await k
              .selectFrom('grc_objects')
              .select('id')
              .where('registre_id', '=', id)
              .where('kind', '=', 'action')
              .where('archived', '=', false)
              .where('id', 'in', ids)
              .execute()
          ).length
        : 0;
      if (connues !== ids.length) throw new HttpError(422, 'Une action citée n’appartient pas à ce plan.');
      await k
        .updateTable('grc_objects')
        .set({ rang: null })
        .where('registre_id', '=', id)
        .where('rang', 'is not', null)
        .execute();
      // Rang = position dans la liste (à partir de 1) ; les identifiants sont uniques, vérifiés ci-dessus.
      if (ids.length)
        await k
          .updateTable('grc_objects')
          .set({ rang: sql<number>`array_position(${ids}::uuid[], id)` })
          .where('id', 'in', ids)
          .execute();
      const nouveau = await this.ecrire(k, id, user.username);
      await this.g.db.audit(user, ip, 'registre.ordre', id, { actions: ids.length, version: nouveau.version }, c);
      await this.g.notify(c, id, nouveau.version, nouveau.referenceId, MODULE, user.username);
      return this.dto(user, nouveau, c);
    }, user.username);
  }

  /** Impact d'un changement de périmètres : éléments, liens et droits concernés, sans rien écrire. */
  private async impact(reg: RegistreRow, avant: string[], apres: string[], k: Kdb, user: SessionUser, c: Client) {
    let autres = 0;
    const nom = async (ids: string[]) => {
      const { visibles, autres: n } = await this.perimetresLisibles(k, ids, user, c);
      autres += n;
      return visibles;
    };
    const n = sql<number>`count(*)::int`.as('n');
    const elements = k
      .selectFrom('grc_objects')
      .select(n)
      .where('registre_id', '=', reg.id)
      .where('archived', '=', false);
    const ajoutes = await nom(apres.filter((x) => !avant.includes(x)));
    const retires = await nom(avant.filter((x) => !apres.includes(x)));
    return {
      ajoutes,
      retires,
      /** Périmètres ajoutés ou retirés que l'appelant ne peut pas lire : comptés, jamais nommés. */
      autresPerimetres: autres,
      elements: (await elements.executeTakeFirstOrThrow()).n,
      series: (await elements.where('kind', '=', 'task_series').executeTakeFirstOrThrow()).n,
      liens: (
        await k
          .selectFrom('grc_links as l')
          .innerJoin('grc_objects as o', 'o.id', 'l.source_id')
          .select(n)
          .where('o.registre_id', '=', reg.id)
          .executeTakeFirstOrThrow()
      ).n,
      droits: (
        await k
          .selectFrom('droits_ressources')
          .select(n)
          .where('resource_type', '=', 'registre')
          .where('resource_id', '=', reg.id)
          .executeTakeFirstOrThrow()
      ).n,
    };
  }
  /** Périmètres nommés pour l'appelant : seuls ceux qu'il peut lire sont nommés, les autres ne sont que comptés. */
  private async perimetresLisibles(k: Kdb, ids: string[], user: SessionUser, c: Client) {
    const noms = ids.length
      ? await k.selectFrom('grc_smsis').select(['id', 'name']).where('id', 'in', ids).orderBy('name').execute()
      : [];
    const admin = await this.g.isAdmin(user, c);
    const visibles: { id: string; name: string }[] = [];
    for (const p of noms) {
      if (!admin)
        try {
          await this.g.access(p.id, user, false, c);
        } catch {
          continue;
        }
      visibles.push(p);
    }
    return { visibles, autres: noms.length - visibles.length };
  }
  /** Commande atomique : le périmètre de référence reste ; les éléments héritent aussitôt, sans écriture individuelle. */
  async setPerimetres(id: string, input: RegistrePerimetresBody, expected: number, user: SessionUser, ip: string) {
    const b = RegistrePerimetresBody.parse(input);
    return this.g.db.tx(async (c, k) => {
      const reg = await this.brut(id, c, true);
      if (!reg) throw new HttpError(404, 'Registre introuvable ou non accessible.');
      await this.exiger(user, reg, null, 'gerer', c);
      if (reg.archived) throw new HttpError(409, 'Registre archivé.');
      const apres = unique(b.perimetres);
      if (!apres.includes(reg.referenceId))
        throw new HttpError(422, 'Le périmètre de référence du registre doit rester rattaché.');
      // apres contient au moins le périmètre de référence : la liste n'est jamais vide.
      const connus = (await k.selectFrom('grc_smsis').select('id').where('id', 'in', apres).execute()).length;
      if (connus !== apres.length) throw new HttpError(422, 'Périmètre inconnu.');
      const avant = await this.perimetresIds(id, c);
      const admin = await this.g.isAdmin(user, c);
      // Rattacher un registre à un périmètre exige de pouvoir au moins le consulter.
      if (!admin) for (const p of apres.filter((x) => !avant.includes(x))) await this.g.access(p, user, false, c);
      const impact = await this.impact(reg, avant, apres, k, user, c);
      if (b.apercu) return { apercu: true as const, impact, version: reg.version };
      if (!b.reason) throw new HttpError(422, 'Un motif de 10 caractères au moins est exigé.');
      if (reg.version !== expected) throw new HttpError(412, 'Le registre a changé. Rechargez avant de confirmer.');
      await k
        .deleteFrom('registre_perimetres')
        .where('registre_id', '=', id)
        .where('smsi_id', 'not in', apres)
        .execute();
      for (const p of apres.filter((x) => !avant.includes(x)))
        await k.insertInto('registre_perimetres').values({ registre_id: id, smsi_id: p }).execute();
      const nouveau = await this.ecrire(k, id, user.username);
      await this.g.db.audit(
        user,
        ip,
        'registre.perimetres.changed',
        id,
        { avant, apres, raison: b.reason, impact: { elements: impact.elements, liens: impact.liens } },
        c,
      );
      await this.g.notify(c, id, nouveau.version, nouveau.referenceId, MODULE, user.username);
      return { apercu: false as const, impact, registre: await this.dto(user, nouveau, c) };
    }, user.username);
  }
  /** Gestionnaire du registre : administrateur ou rôle de gestionnaire attribué sur le registre (arbitrage du RSSI du
      13/11/2026, BUG-049). Un droit de module, même d'administration, ne suffit pas pour archiver. */
  async estGestionnaire(user: SessionUser, reg: RegistreRow, c?: Client): Promise<boolean> {
    if (await this.g.isAdmin(user, c)) return true;
    return roleSuffit(await this.roleDe(user, reg.id, null, c), 'gerer');
  }
  private async exigerGestionnaire(user: SessionUser, reg: RegistreRow, c: Client) {
    await this.g.modules.assert(MODULE);
    if (await this.estGestionnaire(user, reg, c)) return;
    if (await this.peut(user, reg, null, 'lire', c))
      throw new HttpError(403, 'Seul le gestionnaire du registre peut l’archiver ou le désarchiver.');
    throw new HttpError(404, 'Registre introuvable ou non accessible.');
  }
  async archive(id: string, expected: number, user: SessionUser, ip: string) {
    return this.g.db.tx(async (c, k) => {
      const reg = await this.brut(id, c, true);
      if (!reg) throw new HttpError(404, 'Registre introuvable ou non accessible.');
      await this.exigerGestionnaire(user, reg, c);
      if (reg.parDefaut) throw new HttpError(409, 'Le registre par défaut d’un périmètre ne s’archive pas.');
      if (reg.archived) throw new HttpError(409, 'Registre déjà archivé.');
      if (reg.version !== expected) throw new HttpError(412, 'Le registre a changé. Rechargez avant de confirmer.');
      const nouveau = await this.ecrire(k, id, user.username, { archived: true });
      // Les éléments, leurs historiques et leurs preuves sont conservés tels quels.
      await this.g.db.audit(user, ip, 'registre.archived', id, { version: nouveau.version }, c);
      await this.g.notify(c, id, nouveau.version, nouveau.referenceId, MODULE, user.username);
      return this.dto(user, nouveau, c);
    }, user.username);
  }
  /** Désarchive un registre (BUG-049) : mêmes droits que l'archivage ; ses éléments, périmètres et droits sont intacts. */
  async desarchive(id: string, expected: number, user: SessionUser, ip: string) {
    return this.g.db.tx(async (c, k) => {
      const reg = await this.brut(id, c, true);
      if (!reg) throw new HttpError(404, 'Registre introuvable ou non accessible.');
      await this.exigerGestionnaire(user, reg, c);
      if (!reg.archived) throw new HttpError(409, 'Registre non archivé.');
      if (reg.version !== expected) throw new HttpError(412, 'Le registre a changé. Rechargez avant de confirmer.');
      const nouveau = await this.ecrire(k, id, user.username, { archived: false });
      await this.g.db.audit(user, ip, 'registre.unarchived', id, { version: nouveau.version }, c);
      await this.g.notify(c, id, nouveau.version, nouveau.referenceId, MODULE, user.username);
      return this.dto(user, nouveau, c);
    }, user.username);
  }
  /** Page d'éléments non archivés de registres donnés (au moins un), dans l'ordre du plan puis du plus récent. */
  private async pageElements(registres: string[], kind: string | undefined, search: string, offset: number) {
    const filtre = this.g.db.k
      .selectFrom('grc_objects')
      .where('registre_id', 'in', registres)
      .where('archived', '=', false)
      .where('name', 'ilike', motifIlike(search))
      .$if(!!kind, (q) => q.where('kind', '=', kind!));
    const { total } = await filtre.select(sql<number>`count(*)::int`.as('total')).executeTakeFirstOrThrow();
    const items = (
      await filtre
        .select(COLONNES_OBJET)
        .orderBy('rang', (ob) => ob.asc().nullsLast())
        .orderBy('updated_at', 'desc')
        .orderBy('id')
        .limit(50)
        .offset(offset)
        .execute()
    ).map(versObjet);
    return { total, items };
  }
  async elements(id: string, user: SessionUser, kind: string | undefined, search: string, offset: number) {
    const reg = await this.brut(id);
    if (!reg) throw new HttpError(404, 'Registre introuvable ou non accessible.');
    await this.exiger(user, reg, null, 'lire');
    const { total, items } = await this.pageElements([id], kind, search, offset);
    return { registre: await this.dto(user, reg), items, total, nextOffset: offset + 50 < total ? offset + 50 : null };
  }

  /** Éléments des registres d'un périmètre, filtrés par registres choisis : chaque élément n'appartient qu'à un registre,
      donc aucun doublon ; seuls les registres que l'utilisateur peut lire sont considérés. */
  async elementsFiltres(
    user: SessionUser,
    f: { perimetre: string; registres: string[]; kind?: string; search: string; offset: number },
  ) {
    const visibles = (await this.list(user, { perimetre: f.perimetre })).filter(
      (r) => f.registres.length === 0 || f.registres.includes(r.id),
    );
    const ids = visibles.map((r) => r.id);
    if (!ids.length) return { registres: visibles, items: [] as GrcObject[], total: 0, nextOffset: null };
    const { total, items } = await this.pageElements(ids, f.kind, f.search, f.offset);
    return { registres: visibles, items, total, nextOffset: f.offset + 50 < total ? f.offset + 50 : null };
  }

  /* ---------------------------------------------------------------------------------------------- déplacement */
  /** Déplace un élément (ou une série et ses occurrences) vers un autre registre de la même famille. Droits de gestion sur
      les deux registres ; le périmètre de référence peut changer, d'où les contrôles : état du workflow cible, responsable
      autorisé, liens vers d'autres périmètres. L'historique des versions reste celui d'origine. */
  async deplacer(smsi: string, id: string, input: DeplacementBody, expected: number, user: SessionUser, ip: string) {
    const b = DeplacementBody.parse(input);
    return this.g.db.tx(async (c, k) => {
      const o = await this.g.raw(id, c, true);
      if (!o || o.smsiId !== smsi || !o.registreId) throw new HttpError(404, 'Élément introuvable ou non accessible.');
      const source = await this.exigerElement(user, o, 'gerer', c);
      if (o.archived) throw new HttpError(409, 'Élément archivé.');
      const famille = registreKindOf(o.kind, o.data);
      if (!famille || !['action', 'nonconformity', 'task_series'].includes(o.kind))
        throw new HttpError(422, 'Cet élément ne se déplace pas.');
      if (o.kind === 'action' && o.data.seriesId) throw new HttpError(422, 'Une occurrence se déplace avec sa série.');
      const cible = await this.brut(b.registreId, c);
      if (!cible) throw new HttpError(404, 'Registre introuvable ou non accessible.');
      await this.exiger(user, cible, null, 'gerer', c, GRC_MODULES[o.kind]);
      if (cible.archived) throw new HttpError(409, 'Registre cible archivé.');
      if (cible.id === source.id) throw new HttpError(422, 'L’élément est déjà dans ce registre.');
      if (cible.kind !== famille) throw new HttpError(422, 'Le registre cible n’est pas de la même famille.');
      // ADR 0067 §1/§3 : attribuer des droits ou restreindre un élément exige une attribution réelle. Un déplacement ne doit
      // pas donner cette autorité à qui ne l'avait pas, ni rendre l'élément restreint : le rôle de gestionnaire donné
      // automatiquement au créateur d'un registre ne suffit pas pour cela.
      const module = GRC_MODULES[o.kind];
      const restreint = cible.restricted && !source.restricted;
      const attributionSource = await this.peut(user, source, o.id, 'gerer', c, module, 'administrer');
      const gagneAttribution =
        !attributionSource && (await this.peut(user, cible, null, 'gerer', c, module, 'administrer'));
      if ((restreint || gagneAttribution) && !(await this.attributionAttribuee(user, cible, module, c)))
        throw new HttpError(
          403,
          'Déplacement refusé : il étendrait vos droits d’attribution ou rendrait l’élément restreint.',
        );
      const membres = [o];
      if (o.kind === 'task_series')
        for (const r of await objets(k)
          .where(sql<string | null>`data->>'seriesId'`, '=', o.id)
          .where('kind', '=', 'action')
          .forUpdate()
          .execute())
          membres.push(versObjet(r));
      const ids = membres.map((m) => m.id);
      const refs = ids.map((i) => 'object:' + i);
      const nouveau = cible.referenceId;
      const nomPerimetres = async (reg: RegistreRow) => {
        const ids = (
          await k.selectFrom('registre_perimetres').select('smsi_id').where('registre_id', '=', reg.id).execute()
        ).map((p) => p.smsi_id);
        const { visibles, autres } = await this.perimetresLisibles(k, ids, user, c);
        return { perimetres: visibles, autresPerimetres: autres };
      };
      // Liens qui touchent les éléments déplacés (ids et refs ne sont jamais vides : ils contiennent l'élément lui-même).
      const touchesElements = (eb: ExpressionBuilder<DB, 'grc_links'>) =>
        eb.or([eb('source_id', 'in', ids), eb('source_ref', 'in', refs), eb('target_ref', 'in', refs)]);
      // Liens : ceux dont l'autre extrémité est une fiche d'un autre périmètre de référence ne peuvent pas suivre.
      const liens = await k
        .selectFrom('grc_links')
        .select(['id', 'source_ref', 'target_ref', 'type'])
        .where(touchesElements)
        .execute();
      const incompatibles: ImpactDeplacement['liensIncompatibles'] = [];
      const incompatiblesIds: string[] = [];
      let liensMasques = 0;
      for (const l of liens) {
        const autre = refs.includes(l.source_ref) ? l.target_ref : l.source_ref;
        if (!autre.startsWith('object:') || ids.includes(autre.slice(7))) continue;
        const x = await k
          .selectFrom('grc_objects')
          .select(['smsi_id', 'name'])
          .where('id', '=', autre.slice(7))
          .executeTakeFirst();
        if (x && x.smsi_id !== nouveau) {
          incompatiblesIds.push(l.id);
          // Le nom de l'autre extrémité n'est donné que si l'appelant peut la lire ; sinon elle est seulement comptée.
          try {
            await this.g.resolve(x.smsi_id, autre, user, c);
            incompatibles.push({ ref: autre, type: l.type, nom: x.name });
          } catch (e) {
            if (!(e instanceof HttpError) || ![403, 404].includes(e.status)) throw e;
            liensMasques++;
          }
        }
      }
      const problemes: string[] = [];
      if (nouveau !== o.smsiId) {
        const policy = (await this.g.politiqueDe(nouveau, c)).definition;
        for (const m of membres)
          if (m.kind === 'action' && !policy.statuses.some((s) => s.id === m.data.status))
            problemes.push(`« ${m.name} » : état « ${String(m.data.status)} » inconnu du workflow du périmètre cible.`);
        for (const m of membres)
          try {
            await this.g.checkOwner(nouveau, m.data.ownerId ?? null, c);
          } catch {
            problemes.push(`« ${m.name} » : le responsable n’est pas autorisé dans le périmètre cible.`);
          }
      }
      const impact: ImpactDeplacement = {
        depuis: { id: source.id, name: source.name, ...(await nomPerimetres(source)) },
        vers: { id: cible.id, name: cible.name, ...(await nomPerimetres(cible)) },
        elements: membres.length,
        referenceChange: nouveau !== o.smsiId,
        liensConserves: liens.length - incompatiblesIds.length,
        liensIncompatibles: incompatibles,
        liensMasques,
        problemes,
      };
      if (b.apercu) return { apercu: true as const, impact, version: o.version };
      if (!b.reason) throw new HttpError(422, 'Un motif de 10 caractères au moins est exigé.');
      if (o.version !== expected) throw new HttpError(412, 'La fiche a changé. Rechargez avant de confirmer.');
      if (problemes.length) throw new HttpError(422, 'Déplacement impossible : ' + problemes.join(' '));
      if (incompatiblesIds.length && !b.retirerLiensIncompatibles)
        throw new HttpError(409, 'Des liens ne peuvent pas suivre le déplacement : confirmez leur retrait.');
      if (incompatiblesIds.length) await k.deleteFrom('grc_links').where('id', 'in', incompatiblesIds).execute();
      let deplace = o;
      for (const m of membres) {
        const next = versObjet(
          await k
            .updateTable('grc_objects')
            .set((eb) => ({
              smsi_id: nouveau,
              registre_id: cible.id,
              rang: null,
              version: eb('version', '+', 1),
              updated_by: user.username,
              updated_at: sql<Date>`now()`,
            }))
            .where('id', '=', m.id)
            .returning(COLONNES_OBJET)
            .executeTakeFirstOrThrow(),
        );
        await this.g.snapshot(c, next, 'Déplacement : ' + b.reason);
        if (m.id === o.id) deplace = next;
      }
      await k.updateTable('grc_links').set({ smsi_id: nouveau }).where(touchesElements).execute();
      await k.updateTable('grc_notifications').set({ smsi_id: nouveau }).where('object_id', 'in', ids).execute();
      await this.g.db.audit(
        user,
        ip,
        'registre.element.deplace',
        o.id,
        {
          de: source.id,
          vers: cible.id,
          smsiAvant: o.smsiId,
          smsiApres: nouveau,
          elements: membres.length,
          liensRetires: incompatiblesIds.length,
          raison: b.reason,
        },
        c,
      );
      await this.g.notify(c, o.id, deplace.version, nouveau, GRC_MODULES[o.kind], user.username);
      return { apercu: false as const, impact, element: deplace };
    }, user.username);
  }

  /* ------------------------------------------------------------------------------------------------------ droits */
  /** `pour: 'attribuer'` : attribuer ou retirer un droit exige, en plus de la gestion, soit le rôle de gestionnaire attribué
      sur la ressource (délégation de l'ADR 0043), soit le droit d'administrer le module. */
  private async ressource(
    type: TypeRessource,
    id: string,
    user: SessionUser,
    c?: Client,
    pour: 'gerer' | 'attribuer' = 'gerer',
  ) {
    const action: Action | undefined = pour === 'attribuer' ? 'administrer' : undefined;
    if (type === 'registre') {
      const reg = await this.brut(id, c);
      if (!reg) throw new HttpError(404, 'Registre introuvable ou non accessible.');
      await this.exiger(user, reg, null, 'gerer', c, MODULE, action);
      return { reg, objetId: null as string | null };
    }
    const o = await objets(this.k(c)).where('id', '=', id).executeTakeFirst();
    if (!o?.registreId) throw new HttpError(404, 'Élément introuvable ou non accessible.');
    const reg = await this.exigerElement(user, versObjet(o), 'gerer', c, action);
    return { reg, objetId: id as string | null };
  }
  /** Interdit à qui n'est pas administrateur de modifier ses propres droits : droit qui le vise, ou qui vise un groupe
      dont il est membre. */
  private async exigerAutreQueSoi(
    user: SessionUser,
    titulaire: { subjectType: string; subjectId: string },
    c?: Client,
  ) {
    if (await this.g.isAdmin(user, c)) return;
    const soi =
      titulaire.subjectType === 'utilisateur'
        ? titulaire.subjectId === user.id
        : !!(await this.k(c)
            .selectFrom('user_groups')
            .select('user_id')
            .where('group_id', '=', titulaire.subjectId)
            .where('user_id', '=', user.id)
            .executeTakeFirst());
    if (soi) throw new HttpError(403, 'Vous ne pouvez pas modifier vos propres droits.');
  }
  async droits(type: TypeRessource, id: string, user: SessionUser) {
    await this.ressource(type, id, user);
    return (
      await this.g.db.k
        .selectFrom('droits_ressources as d')
        .leftJoin('users as u', (j) => j.on('d.subject_type', '=', 'utilisateur').onRef('u.id', '=', 'd.subject_id'))
        .leftJoin('groups as g', (j) => j.on('d.subject_type', '=', 'groupe').onRef('g.id', '=', 'd.subject_id'))
        .select([
          'd.id',
          'd.subject_type as subjectType',
          'd.subject_id as subjectId',
          'd.role',
          sql<string>`CASE WHEN d.subject_type = 'utilisateur' THEN coalesce(nullif(u.display_name, ''), u.username, 'Compte supprimé') ELSE coalesce(g.name, 'Groupe supprimé') END`.as(
            'libelle',
          ),
          'd.granted_by as grantedBy',
          'd.granted_at as grantedAt',
        ])
        .where('d.resource_type', '=', type)
        .where('d.resource_id', '=', id)
        .orderBy('d.subject_type')
        .orderBy('libelle')
        .orderBy('d.id')
        .execute()
    ).map((r) => ({ ...r, grantedAt: r.grantedAt.toISOString() }));
  }
  /** Vue des accès d'une personne ou d'un groupe : pour chaque registre, le rôle attribué (et son origine) et, pour une
      personne, les droits effectifs calculés par le serveur avec les contrôles réels. Réservée aux administrateurs des
      droits ; paginée et filtrable par nom de registre. Les registres archivés sont exclus. */
  async accesDuSujet(
    type: 'utilisateur' | 'groupe',
    id: string,
    f: { q: string; limite: number; decalage: number },
  ): Promise<AccesSujetPage> {
    const k = this.g.db.k;
    const sujet =
      type === 'utilisateur'
        ? await k
            .selectFrom('users')
            .select(['id', sql<string>`coalesce(nullif(display_name, ''), username)`.as('libelle'), 'username'])
            .where('id', '=', id)
            .executeTakeFirst()
        : await k
            .selectFrom('groups')
            .select(['id', 'name as libelle', 'name as username'])
            .where('id', '=', id)
            .executeTakeFirst();
    if (!sujet) throw new HttpError(404, type === 'utilisateur' ? 'Compte introuvable.' : 'Groupe introuvable.');
    const filtre = this.registres().where('r.archived', '=', false).where('r.name', 'ilike', motifIlike(f.q));
    const { total } = await filtre
      .clearSelect()
      .select(sql<number>`count(*)::int`.as('total'))
      .executeTakeFirstOrThrow();
    const regs = (
      await filtre.orderBy('r.kind').orderBy('r.name').orderBy('r.id').limit(f.limite).offset(f.decalage).execute()
    ).map(versRegistre);
    const ids = regs.map((r) => r.id);
    // Rôles attribués, directement ou par un groupe (pour un groupe : les siens seulement).
    const droits = !ids.length
      ? []
      : type === 'utilisateur'
        ? await k
            .selectFrom('droits_ressources as d')
            .leftJoin('groups as g', (j) => j.on('d.subject_type', '=', 'groupe').onRef('g.id', '=', 'd.subject_id'))
            .select([
              'd.resource_id as registre',
              'd.role',
              sql<boolean>`d.subject_type = 'utilisateur'`.as('direct'),
              'g.name as groupe',
            ])
            .where('d.resource_type', '=', 'registre')
            .where('d.resource_id', 'in', ids)
            .where((eb) =>
              eb.or([
                eb.and([eb('d.subject_type', '=', 'utilisateur'), eb('d.subject_id', '=', id)]),
                eb.and([
                  eb('d.subject_type', '=', 'groupe'),
                  eb('d.subject_id', 'in', eb.selectFrom('user_groups').select('group_id').where('user_id', '=', id)),
                ]),
              ]),
            )
            .execute()
        : await k
            .selectFrom('droits_ressources as d')
            .innerJoin('groups as g', 'g.id', 'd.subject_id')
            .select(['d.resource_id as registre', 'd.role', sql<boolean>`false`.as('direct'), 'g.name as groupe'])
            .where('d.resource_type', '=', 'registre')
            .where('d.resource_id', 'in', ids)
            .where('d.subject_type', '=', 'groupe')
            .where('d.subject_id', '=', id)
            .execute();
    const perimetres = ids.length
      ? await k
          .selectFrom('registre_perimetres as p')
          .innerJoin('grc_smsis as s', 's.id', 'p.smsi_id')
          .select(['p.registre_id as registre', 's.id', 's.name'])
          .where('p.registre_id', 'in', ids)
          .orderBy('s.name')
          .execute()
      : [];
    // La personne telle que les contrôles la voient : mêmes droits de module, mêmes périmètres, mêmes administrateurs.
    const personne: SessionUser | null =
      type === 'utilisateur'
        ? ({
            id: sujet.id,
            username: sujet.username,
            displayName: sujet.libelle,
            roles: [],
            rights: new Rights(effectivePermissions(await loadGrants(this.g.db.pool, sujet.id)).keys()),
          } as unknown as SessionUser)
        : null;
    const admin = personne ? await this.g.isAdmin(personne) : false;
    const items: AccesSujetRegistre[] = [];
    for (const reg of regs) {
      const mes = droits.filter((d) => d.registre === reg.id);
      let role: RoleRessource | null = null;
      for (const d of mes) if (!role || RANG_ROLE[d.role] > RANG_ROLE[role]) role = d.role;
      const peut = personne
        ? {
            lire: await this.peut(personne, reg, null, 'lire'),
            contribuer: await this.peut(personne, reg, null, 'contribuer'),
            gerer: await this.peut(personne, reg, null, 'gerer'),
          }
        : undefined;
      const source: AccesSujetRegistre['source'] = admin
        ? 'administrateur'
        : role
          ? 'role'
          : peut?.lire
            ? 'module'
            : 'aucune';
      items.push({
        registre: {
          id: reg.id,
          name: reg.name,
          kind: reg.kind,
          restreint: reg.restricted,
          perimetres: perimetres.filter((p) => p.registre === reg.id).map(({ id: pid, name }) => ({ id: pid, name })),
        },
        role,
        origines: mes.map((d) =>
          d.direct
            ? { type: 'direct', libelle: 'Attribué directement' }
            : { type: 'groupe', libelle: d.groupe ?? 'Groupe supprimé' },
        ),
        ...(peut ? { peut } : {}),
        source,
      });
    }
    return {
      sujet: { type, id: sujet.id, libelle: sujet.libelle },
      total,
      limite: f.limite,
      decalage: f.decalage,
      items,
    };
  }
  /** Utilisateurs et groupes proposables à l'attribution d'un droit : réservé à qui gère la ressource (aucune liste d'annuaire
      n'est servie aux autres). */
  async titulaires(type: TypeRessource, id: string, user: SessionUser, q: string) {
    await this.ressource(type, id, user);
    const motif = motifIlike(q);
    const k = this.g.db.k;
    const utilisateurs = await k
      .selectFrom('users')
      .select(['id', sql<string>`coalesce(nullif(display_name, ''), username)`.as('libelle')])
      .where('disabled', '=', false)
      .where((eb) => eb.or([eb('username', 'ilike', motif), eb('display_name', 'ilike', motif)]))
      .orderBy('libelle')
      .limit(20)
      .execute();
    const groupes = await k
      .selectFrom('groups')
      .select(['id', 'name as libelle'])
      .where('name', 'ilike', motif)
      .orderBy('name')
      .limit(20)
      .execute();
    return { utilisateurs, groupes };
  }
  async accorder(type: TypeRessource, id: string, input: DroitBody, user: SessionUser, ip: string) {
    const b = DroitBody.parse(input);
    return this.g.db.tx(async (c, k) => {
      await this.ressource(type, id, user, c, 'attribuer');
      await this.exigerAutreQueSoi(user, b, c);
      const existe =
        b.subjectType === 'utilisateur'
          ? await k
              .selectFrom('users')
              .select('id')
              .where('id', '=', b.subjectId)
              .where('disabled', '=', false)
              .executeTakeFirst()
          : await k.selectFrom('groups').select('id').where('id', '=', b.subjectId).executeTakeFirst();
      if (!existe) throw new HttpError(422, 'Titulaire du droit introuvable.');
      const avant = await this.droitDe(k, type, id, b).forUpdate().executeTakeFirst();
      const r = await k
        .insertInto('droits_ressources')
        .values({
          resource_type: type,
          resource_id: id,
          subject_type: b.subjectType,
          subject_id: b.subjectId,
          role: b.role,
          granted_by: user.username,
        })
        .onConflict((oc) =>
          oc.columns(['resource_type', 'resource_id', 'subject_type', 'subject_id']).doUpdateSet((eb) => ({
            role: eb.ref('excluded.role'),
            granted_by: eb.ref('excluded.granted_by'),
            granted_at: sql<Date>`now()`,
          })),
        )
        .returning('id')
        .executeTakeFirstOrThrow();
      await this.g.db.audit(
        user,
        ip,
        'droit.accorde',
        id,
        {
          ressource: type,
          titulaire: `${b.subjectType}:${b.subjectId}`,
          role: b.role,
          ancienRole: avant?.role ?? null,
          ...(b.motif ? { motif: b.motif } : {}),
        },
        c,
      );
      return { id: r.id };
    }, user.username);
  }
  /** Droit attribué à un titulaire sur une ressource. */
  private droitDe(k: Kdb, type: TypeRessource, id: string, b: Pick<DroitBody, 'subjectType' | 'subjectId'>) {
    return k
      .selectFrom('droits_ressources')
      .select('role')
      .where('resource_type', '=', type)
      .where('resource_id', '=', id)
      .where('subject_type', '=', b.subjectType)
      .where('subject_id', '=', b.subjectId);
  }
  /** Aperçu d'une attribution : rôle avant et après, personnes concernées, rôles qui subsistent. N'écrit rien. */
  async apercuDroit(type: TypeRessource, id: string, input: DroitBody, user: SessionUser): Promise<ApercuDroit> {
    const b = DroitBody.parse(input);
    await this.ressource(type, id, user, undefined, 'attribuer');
    await this.exigerAutreQueSoi(user, b);
    const k = this.g.db.k;
    const titulaire =
      b.subjectType === 'utilisateur'
        ? await k
            .selectFrom('users')
            .select(sql<string>`coalesce(nullif(display_name, ''), username)`.as('libelle'))
            .where('id', '=', b.subjectId)
            .where('disabled', '=', false)
            .executeTakeFirst()
        : await k.selectFrom('groups').select('name as libelle').where('id', '=', b.subjectId).executeTakeFirst();
    if (!titulaire) throw new HttpError(422, 'Titulaire du droit introuvable.');
    const avant: RoleRessource | null = (await this.droitDe(k, type, id, b).executeTakeFirst())?.role ?? null;
    let personnes = 1;
    let subsistants: ApercuDroit['subsistants'] = [];
    let dejaPlusEleves = 0;
    if (b.subjectType === 'utilisateur') {
      subsistants = (
        await k
          .selectFrom('droits_ressources as d')
          .innerJoin('groups as g', 'g.id', 'd.subject_id')
          .select(['d.role', 'g.name as libelle'])
          .where('d.resource_type', '=', type)
          .where('d.resource_id', '=', id)
          .where('d.subject_type', '=', 'groupe')
          .where('d.subject_id', 'in', (eb) =>
            eb.selectFrom('user_groups').select('group_id').where('user_id', '=', b.subjectId),
          )
          .orderBy('g.name')
          .execute()
      ).map((r) => ({ role: r.role, libelle: `Groupe ${r.libelle}` }));
    } else {
      personnes = (
        await k
          .selectFrom('user_groups as ug')
          .innerJoin('users as u', 'u.id', 'ug.user_id')
          .select(sql<number>`count(*)::int`.as('n'))
          .where('ug.group_id', '=', b.subjectId)
          .where('u.disabled', '=', false)
          .where((eb) => eb.or([eb('u.expires_at', 'is', null), eb('u.expires_at', '>', sql<Date>`now()`)]))
          .executeTakeFirstOrThrow()
      ).n;
      // Rangs des rôles comparés en SQL, comme RANG_ROLE côté serveur.
      dejaPlusEleves = (
        await k
          .selectFrom('droits_ressources as d')
          .select(sql<number>`count(DISTINCT d.subject_id)::int`.as('n'))
          .where('d.resource_type', '=', type)
          .where('d.resource_id', '=', id)
          .where('d.subject_type', '=', 'utilisateur')
          .where('d.subject_id', 'in', (eb) =>
            eb.selectFrom('user_groups').select('user_id').where('group_id', '=', b.subjectId),
          )
          .where(
            sql<boolean>`CASE d.role WHEN 'lecteur' THEN 1 WHEN 'contributeur' THEN 2 ELSE 3 END >
              CASE ${b.role}::text WHEN 'lecteur' THEN 1 WHEN 'contributeur' THEN 2 ELSE 3 END`,
          )
          .executeTakeFirstOrThrow()
      ).n;
    }
    return {
      apercu: true,
      titulaire: { type: b.subjectType, id: b.subjectId, libelle: titulaire.libelle },
      avant,
      apres: b.role,
      personnes,
      subsistants,
      dejaPlusEleves,
      inchange: avant === b.role,
    };
  }
  async retirer(type: TypeRessource, id: string, droitId: string, user: SessionUser, ip: string) {
    return this.g.db.tx(async (c, k) => {
      await this.ressource(type, id, user, c, 'attribuer');
      const cible = await k
        .selectFrom('droits_ressources')
        .select(['subject_type', 'subject_id'])
        .where('id', '=', droitId)
        .where('resource_type', '=', type)
        .where('resource_id', '=', id)
        .executeTakeFirst();
      if (!cible) throw new HttpError(404, 'Droit introuvable.');
      await this.exigerAutreQueSoi(user, { subjectType: cible.subject_type, subjectId: cible.subject_id }, c);
      const r = await k
        .deleteFrom('droits_ressources')
        .where('id', '=', droitId)
        .where('resource_type', '=', type)
        .where('resource_id', '=', id)
        .returning(['subject_type', 'subject_id', 'role'])
        .executeTakeFirst();
      if (!r) throw new HttpError(404, 'Droit introuvable.');
      await this.g.db.audit(
        user,
        ip,
        'droit.retire',
        id,
        { ressource: type, titulaire: `${r.subject_type}:${r.subject_id}`, role: r.role },
        c,
      );
    }, user.username);
  }
}
