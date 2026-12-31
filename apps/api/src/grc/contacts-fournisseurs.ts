/* Contacts des fournisseurs (ADR 0120 ; demande du RSSI du 12/12/2026). Le registre reste celui de l'état historique (sans
   copie, contrat inchangé) ; les contacts vivent dans la table fournisseurs_contacts (migration 110), rattachés par
   l'identifiant du fournisseur, sur le modèle du logo (ADR 0119) et de la matrice RACI (ADR 0113). Données personnelles :
   champs limités et bornés (packages/shared/src/contacts-fournisseurs.ts), aucun export nouveau, effacés avec le
   fournisseur (identifiant réattribué) et par la remise à vide. Droits : ceux du registre des fournisseurs (lire ; modifier
   pour ajouter et modifier ; supprimer pour retirer, ADR 0068). Aucun cloisonnement par périmètre (ADR 0032). Concurrence :
   If-Match sur la version du contact pour la modification et le retrait. Journal : identifiant et type du contact, jamais
   ses coordonnées. */
import {
  CONTACT_BORNES,
  ContactFournisseurBody,
  ContactFournisseurModification,
  type ContactFournisseur,
  type TypeContact,
} from '@suivi/shared';
import { isObject } from '@suivi/shared/legacy';
import { sql } from 'kysely';
import type { SessionUser } from '../auth.js';
import type { Client, Kdb } from '../db/db.js';
import { conflict } from '../http/concurrency.js';
import { HttpError } from '../http/errors.js';
import { DEFAULT_SMSI, type Grc } from './core.js';

const ref = (id: string) => `legacy:suppliers:${id}`;
type Ligne = {
  id: string;
  fournisseur_id: string;
  type: string;
  nom: string;
  prenom: string;
  role: string;
  email: string;
  telephone: string;
  ordre: number;
  version: number;
  cree_le: Date;
  mise_a_jour_le: Date;
  mise_a_jour_par: string;
};
const contact = (r: Ligne): ContactFournisseur => ({
  id: r.id,
  fournisseurId: r.fournisseur_id,
  type: r.type as TypeContact,
  nom: r.nom,
  prenom: r.prenom,
  role: r.role,
  email: r.email,
  telephone: r.telephone,
  ordre: r.ordre,
  version: r.version,
  creeLe: r.cree_le.toISOString(),
  misAJourLe: r.mise_a_jour_le.toISOString(),
  misAJourPar: r.mise_a_jour_par,
});
const INTROUVABLE = 'Contact introuvable pour ce fournisseur.';

export class GrcContactsFournisseurs {
  constructor(private readonly g: Grc) {}

  /** Le fournisseur doit être dans le registre de l'état historique. */
  private async fournisseur(id: string, c?: Client) {
    const state = await this.g.legacy.recompose(c);
    const liste = Array.isArray(state?.data.suppliers) ? state.data.suppliers : [];
    if (!liste.some((s) => isObject(s) && s.id === id)) throw new HttpError(404, 'Fournisseur absent du registre.');
  }
  private async ligne(k: Kdb, fournisseurId: string, contactId: string) {
    return (await k
      .selectFrom('fournisseurs_contacts')
      .selectAll()
      .where('id', '=', contactId)
      .where('fournisseur_id', '=', fournisseurId)
      .forUpdate()
      .executeTakeFirst()) as Ligne | undefined;
  }

  /** Contacts du fournisseur, dans leur ordre de saisie. */
  async liste(id: string, user: SessionUser): Promise<ContactFournisseur[]> {
    await this.g.permission(user, 'fournisseurs', 'lire');
    await this.fournisseur(id);
    const lignes = await this.g.db.k
      .selectFrom('fournisseurs_contacts')
      .selectAll()
      .where('fournisseur_id', '=', id)
      .orderBy('ordre')
      .orderBy('cree_le')
      .execute();
    return (lignes as Ligne[]).map(contact);
  }

  /** Ajoute un contact en fin de liste (50 au plus par fournisseur). */
  async creer(id: string, input: unknown, user: SessionUser, ip: string): Promise<ContactFournisseur> {
    await this.g.permission(user, 'fournisseurs', 'modifier');
    const body = ContactFournisseurBody.parse(input);
    return this.g.db.tx(async (c, k) => {
      await this.fournisseur(id, c);
      // Verrou du registre des contacts de ce fournisseur : deux ajouts simultanés ne prennent pas le même rang.
      await sql`SELECT pg_advisory_xact_lock(727290, hashtext(${id}))`.execute(k);
      const n = await k
        .selectFrom('fournisseurs_contacts')
        .select([(eb) => eb.fn.countAll<string>().as('n'), (eb) => eb.fn.max('ordre').as('dernier')])
        .where('fournisseur_id', '=', id)
        .executeTakeFirstOrThrow();
      if (Number(n.n) >= CONTACT_BORNES.parFournisseur)
        throw new HttpError(422, `${CONTACT_BORNES.parFournisseur} contacts au plus par fournisseur.`);
      const r = (await k
        .insertInto('fournisseurs_contacts')
        .values({
          fournisseur_id: id,
          ...body,
          ordre: n.dernier === null ? 0 : Number(n.dernier) + 1,
          mise_a_jour_par: user.username,
        })
        .returningAll()
        .executeTakeFirstOrThrow()) as Ligne;
      await this.g.db.audit(user, ip, 'supplier.contact.created', ref(id), { contact: r.id, type: r.type }, c);
      await this.g.notify(c, ref(id), r.version, DEFAULT_SMSI, 'fournisseurs', user.username);
      return contact(r);
    }, user.username);
  }

  /** Modifie les champs envoyés (If-Match = version du contact) ; le contact obtenu est revalidé en entier. */
  async modifier(
    id: string,
    contactId: string,
    input: unknown,
    attendue: number,
    user: SessionUser,
    ip: string,
  ): Promise<ContactFournisseur> {
    await this.g.permission(user, 'fournisseurs', 'modifier');
    const modif = ContactFournisseurModification.parse(input);
    return this.g.db.tx(async (c, k) => {
      await this.fournisseur(id, c);
      const avant = await this.ligne(k, id, contactId);
      if (!avant) throw new HttpError(404, INTROUVABLE);
      if (avant.version !== attendue) throw conflict({ ...contact(avant), updated_by: avant.mise_a_jour_par });
      const champs = ContactFournisseurBody.parse({
        type: avant.type,
        nom: avant.nom,
        prenom: avant.prenom,
        role: avant.role,
        email: avant.email,
        telephone: avant.telephone,
        ...modif,
      });
      const r = (await k
        .updateTable('fournisseurs_contacts')
        .set((eb) => ({
          ...champs,
          version: eb('version', '+', 1),
          mise_a_jour_le: sql<Date>`now()`,
          mise_a_jour_par: user.username,
        }))
        .where('id', '=', contactId)
        .returningAll()
        .executeTakeFirstOrThrow()) as Ligne;
      await this.g.db.audit(user, ip, 'supplier.contact.updated', ref(id), { contact: r.id, type: r.type }, c);
      await this.g.notify(c, ref(id), r.version, DEFAULT_SMSI, 'fournisseurs', user.username);
      return contact(r);
    }, user.username);
  }

  /** Retire un contact (If-Match = version du contact). Un contact dont le fournisseur a quitté le registre se retire
      aussi : seule l'absence du contact donne 404. */
  async retirer(id: string, contactId: string, attendue: number, user: SessionUser, ip: string) {
    await this.g.permission(user, 'fournisseurs', 'supprimer');
    await this.g.db.tx(async (c, k) => {
      const avant = await this.ligne(k, id, contactId);
      if (!avant) throw new HttpError(404, INTROUVABLE);
      if (avant.version !== attendue) throw conflict({ ...contact(avant), updated_by: avant.mise_a_jour_par });
      await k.deleteFrom('fournisseurs_contacts').where('id', '=', contactId).execute();
      await this.g.db.audit(user, ip, 'supplier.contact.deleted', ref(id), { contact: avant.id, type: avant.type }, c);
      await this.g.notify(c, ref(id), avant.version + 1, DEFAULT_SMSI, 'fournisseurs', user.username);
    }, user.username);
  }

  /** Identifiant attribué à un nouveau fournisseur : les contacts d'un ancien fournisseur retiré du registre qui portait le
      même identifiant sont effacés, pour qu'ils ne passent pas au nouveau (appelé dans la transaction de création). */
  async effacerOrphelins(c: Client, k: Kdb, id: string, user: SessionUser, ip: string) {
    const r = await k.deleteFrom('fournisseurs_contacts').where('fournisseur_id', '=', id).returning('id').execute();
    if (r.length)
      await this.g.db.audit(user, ip, 'supplier.contact.orphans_deleted', ref(id), { contacts: r.length }, c);
  }
}
