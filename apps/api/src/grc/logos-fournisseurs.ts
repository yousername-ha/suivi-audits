/* Logo des fournisseurs (ADR 0119 ; demande du RSSI du 12/12/2026). Le registre reste celui de l'état historique (sans copie,
   contrat inchangé) ; le logo vit dans la table fournisseurs_logos (migration 109), une ligne au plus par fournisseur, sur
   le modèle de la matrice RACI (ADR 0113). Formats et taille : ceux du logo de l'organisation (PNG ou JPEG reconnus par leur
   signature binaire, 256 Ko au plus ; packages/shared/src/logos-fournisseurs.ts). Droits : ceux du registre des
   fournisseurs (lire ; modifier pour déposer ou remplacer ; supprimer pour retirer, ADR 0068). Aucun cloisonnement par
   périmètre (ADR 0032). Journal : fournisseur, type et taille, jamais le contenu. */
import { LOGO_REFUS_FORMAT, typeLogo, type LogoFournisseur, type TypeLogo } from '@suivi/shared';
import { isObject } from '@suivi/shared/legacy';
import { sql } from 'kysely';
import type { SessionUser } from '../auth.js';
import type { Client, Kdb } from '../db/db.js';
import { HttpError } from '../http/errors.js';
import { DEFAULT_SMSI, type Grc } from './core.js';

const ref = (id: string) => `legacy:suppliers:${id}`;
type Entete = {
  fournisseur_id: string;
  type_mime: string;
  taille: number;
  version: number;
  mise_a_jour_le: Date;
};
const logo = (r: Entete): LogoFournisseur => ({
  fournisseurId: r.fournisseur_id,
  type: r.type_mime as TypeLogo,
  taille: Number(r.taille),
  version: r.version,
  misAJourLe: r.mise_a_jour_le.toISOString(),
});

export class GrcLogosFournisseurs {
  constructor(private readonly g: Grc) {}

  /** Identifiants du registre de l'état historique. */
  private async registre(c?: Client) {
    const state = await this.g.legacy.recompose(c);
    const liste = Array.isArray(state?.data.suppliers) ? state.data.suppliers : [];
    return new Set(
      liste
        .filter(isObject)
        .map((s) => s.id)
        .filter((id): id is string => typeof id === 'string'),
    );
  }

  /** Logos des fournisseurs présents au registre (sans contenu) : une seule requête pour toute la liste ; un logo dont le
      fournisseur a quitté le registre est ignoré. */
  async liste(user: SessionUser): Promise<LogoFournisseur[]> {
    await this.g.permission(user, 'fournisseurs', 'lire');
    const registre = await this.registre();
    const lignes = await this.g.db.k
      .selectFrom('fournisseurs_logos')
      .select([
        'fournisseur_id',
        'type_mime',
        sql<number>`octet_length(contenu)`.as('taille'),
        'version',
        'mise_a_jour_le',
      ])
      .orderBy('fournisseur_id')
      .execute();
    return lignes.filter((r) => registre.has(r.fournisseur_id)).map(logo);
  }

  /** Image du fournisseur ; 404 sans logo. Le registre n'est pas relu à chaque image (une image par carte de la liste) :
      la liste ci-dessus ne renvoie que les logos des fournisseurs présents au registre. */
  async image(id: string, user: SessionUser): Promise<{ type: TypeLogo; contenu: Buffer }> {
    await this.g.permission(user, 'fournisseurs', 'lire');
    const r = await this.g.db.k
      .selectFrom('fournisseurs_logos')
      .select(['type_mime', 'contenu'])
      .where('fournisseur_id', '=', id)
      .executeTakeFirst();
    if (!r) throw new HttpError(404, 'Aucun logo pour ce fournisseur.');
    return { type: r.type_mime as TypeLogo, contenu: r.contenu };
  }

  /** Dépose ou remplace le logo (PNG ou JPEG, signature binaire ; la taille est bornée par la route). Le dernier dépôt
      l'emporte, comme pour le logo de l'organisation. */
  async deposer(id: string, corps: unknown, user: SessionUser, ip: string): Promise<LogoFournisseur> {
    await this.g.permission(user, 'fournisseurs', 'modifier');
    const contenu = Buffer.isBuffer(corps) ? corps : null;
    const type = contenu ? typeLogo(contenu) : null;
    if (!contenu || !type) throw new HttpError(422, LOGO_REFUS_FORMAT);
    return this.g.db.tx(async (c, k) => {
      if (!(await this.registre(c)).has(id)) throw new HttpError(404, 'Fournisseur absent du registre.');
      const avant = await k
        .selectFrom('fournisseurs_logos')
        .select('version')
        .where('fournisseur_id', '=', id)
        .forUpdate()
        .executeTakeFirst();
      const r = await k
        .insertInto('fournisseurs_logos')
        .values({ fournisseur_id: id, type_mime: type, contenu, mise_a_jour_par: user.username })
        .onConflict((oc) =>
          oc.column('fournisseur_id').doUpdateSet((eb) => ({
            type_mime: eb.ref('excluded.type_mime'),
            contenu: eb.ref('excluded.contenu'),
            version: sql<number>`fournisseurs_logos.version + 1`,
            mise_a_jour_le: sql<Date>`now()`,
            mise_a_jour_par: eb.ref('excluded.mise_a_jour_par'),
          })),
        )
        .returning(['fournisseur_id', 'type_mime', 'version', 'mise_a_jour_le'])
        .executeTakeFirstOrThrow();
      await this.g.db.audit(
        user,
        ip,
        avant ? 'supplier.logo.replaced' : 'supplier.logo.created',
        ref(id),
        { type, taille: contenu.length },
        c,
      );
      await this.g.notify(c, ref(id), r.version, DEFAULT_SMSI, 'fournisseurs', user.username);
      return logo({ ...r, taille: contenu.length });
    }, user.username);
  }

  /** Retire le logo. Un logo dont le fournisseur a quitté le registre (signalé par le contrôle des relations) se retire
      aussi : seule l'absence de logo donne 404. */
  async retirer(id: string, user: SessionUser, ip: string) {
    await this.g.permission(user, 'fournisseurs', 'supprimer');
    await this.g.db.tx(async (c, k) => {
      const r = await k
        .deleteFrom('fournisseurs_logos')
        .where('fournisseur_id', '=', id)
        .returning(['type_mime', sql<number>`octet_length(contenu)`.as('taille'), 'version'])
        .executeTakeFirst();
      if (!r) throw new HttpError(404, 'Aucun logo pour ce fournisseur.');
      await this.g.db.audit(
        user,
        ip,
        'supplier.logo.deleted',
        ref(id),
        { type: r.type_mime, taille: Number(r.taille) },
        c,
      );
      await this.g.notify(c, ref(id), r.version + 1, DEFAULT_SMSI, 'fournisseurs', user.username);
    }, user.username);
  }

  /** Identifiant attribué à un nouveau fournisseur : le logo d'un ancien fournisseur retiré du registre qui portait le même
      identifiant est effacé, pour qu'il ne passe pas au nouveau (appelé dans la transaction de création). */
  async effacerOrphelin(c: Client, k: Kdb, id: string, user: SessionUser, ip: string) {
    const r = await k
      .deleteFrom('fournisseurs_logos')
      .where('fournisseur_id', '=', id)
      .returning(['type_mime', sql<number>`octet_length(contenu)`.as('taille')])
      .executeTakeFirst();
    if (r)
      await this.g.db.audit(
        user,
        ip,
        'supplier.logo.orphan_deleted',
        ref(id),
        { type: r.type_mime, taille: Number(r.taille) },
        c,
      );
  }
}
