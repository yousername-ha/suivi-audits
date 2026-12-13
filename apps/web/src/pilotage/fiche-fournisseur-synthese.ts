/* Fiche du fournisseur en style « Verre », critique de la fenêtre, lot 2 (décision du RSSI du 13/12/2026, « tout ») :
   bande de synthèse en tête de fiche, compteurs des onglets, raison d'un enregistrement impossible, contrôles types sans
   doublon, champ visé par une erreur du serveur. Fonctions pures : elles ne lisent que les champs déjà rendus par l'API
   (GET /api/suppliers, contacts, évaluations, matrice RACI, évaluations par le clausier) ; aucune note ni aucun seuil
   nouveau. */
import { pluriel } from '@suivi/shared';
import { ApiError } from '../api';
import {
  jourFr,
  sansAccents,
  tonChamp,
  type ControleFournisseur,
  type Fournisseur,
  type TonFournisseur,
} from './fournisseurs-types';
import { echeanceCertificat, signeAcces } from './fournisseurs-verre';

/** Pastille de la bande de synthèse : libellé visible ; `signe` et `texte` pour un accès (« MFA ✓ », lu « MFA : oui »). */
export interface PastilleSynthese {
  cle: string;
  libelle: string;
  ton: TonFournisseur;
  signe?: string;
  texte?: string;
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Prochaine échéance des certificats : la plus proche date de validité (un certificat expiré passe devant). */
export function echeanceCertificats(
  f: Pick<Fournisseur, 'certs' | 'certificateState'>,
  aujourdhui: string,
): PastilleSynthese {
  const dates = f.certs
    .map((c) => c.validUntil ?? '')
    .filter((d) => DATE.test(d))
    .sort();
  if (!f.certs.length)
    return f.certificateState[0] === 'À fournir'
      ? { cle: 'certificat', libelle: 'Certificat à fournir', ton: 'warn' }
      : { cle: 'certificat', libelle: 'Aucun certificat', ton: 'neutral' };
  const d = dates[0];
  if (!d) return { cle: 'certificat', libelle: 'Date de certificat à saisir', ton: 'warn' };
  if (d < aujourdhui) return { cle: 'certificat', libelle: `Certificat expiré le ${jourFr(d)}`, ton: 'bad' };
  return {
    cle: 'certificat',
    libelle: `Certificat jusqu’au ${jourFr(d)}`,
    ton: echeanceCertificat({ validUntil: d }, aujourdhui).ton,
  };
}

/** Bande de synthèse de la fiche (F17) : évaluation, criticité, SaaS, HDS, MFA, SSO, contacts, certificat, matrice RACI.
    `contacts` et `alertesRaci` : undefined tant que la donnée n'est pas lue (pastille omise) ; `alertesRaci` null : aucune
    matrice. */
export function syntheseFiche(
  f: Pick<
    Fournisseur,
    'current' | 'toReview' | 'critical' | 'saas' | 'hds' | 'mfa' | 'sso' | 'certs' | 'certificateState'
  >,
  o: { contacts?: number; alertesRaci?: number | null; aujourdhui: string },
): PastilleSynthese[] {
  const out: PastilleSynthese[] = [];
  if (!f.current) out.push({ cle: 'evaluation', libelle: 'Non évalué', ton: 'warn' });
  else if (f.toReview)
    out.push({ cle: 'evaluation', libelle: `À réévaluer (évalué le ${jourFr(f.current.evaluatedAt)})`, ton: 'bad' });
  else out.push({ cle: 'evaluation', libelle: `Évalué le ${jourFr(f.current.evaluatedAt)}`, ton: 'good' });
  out.push(
    f.critical === 'Oui'
      ? { cle: 'criticite', libelle: 'Critique', ton: 'warn' }
      : f.critical === 'Non'
        ? { cle: 'criticite', libelle: 'Non critique', ton: 'neutral' }
        : { cle: 'criticite', libelle: 'Criticité non renseignée', ton: 'neutral' },
  );
  out.push(
    f.saas ? { cle: 'saas', libelle: 'SaaS', ton: 'info' } : { cle: 'saas', libelle: 'Hors SaaS', ton: 'neutral' },
  );
  for (const [cle, libelle, champ] of [
    ['hds', 'HDS', 'hds'],
    ['mfa', 'MFA', 'mfa'],
    ['sso', 'SSO', 'sso'],
  ] as const) {
    const s = signeAcces(f[champ]);
    out.push({ cle, libelle, signe: s.signe, texte: s.texte, ton: tonChamp(champ, f[champ]) });
  }
  if (o.contacts !== undefined)
    out.push(
      o.contacts
        ? { cle: 'contacts', libelle: pluriel(o.contacts, 'contact', 'contacts'), ton: 'neutral' }
        : { cle: 'contacts', libelle: 'Aucun contact', ton: 'neutral' },
    );
  out.push(echeanceCertificats(f, o.aujourdhui));
  if (o.alertesRaci === null) out.push({ cle: 'raci', libelle: 'Pas de matrice RACI', ton: 'neutral' });
  else if (o.alertesRaci === 0) out.push({ cle: 'raci', libelle: 'RACI conforme', ton: 'good' });
  else if (o.alertesRaci !== undefined)
    out.push({
      cle: 'raci',
      libelle: `RACI : ${pluriel(o.alertesRaci, 'activité à revoir', 'activités à revoir')}`,
      ton: 'warn',
    });
  return out;
}

/** Compteur d'un onglet (F16) : chiffre affiché, texte lu par les lecteurs d'écran, ton « attention » pour une alerte. */
export interface CompteOnglet {
  texte: string;
  lecteur: string;
  alerte: boolean;
}
export function comptesOnglets(o: {
  contacts?: number;
  certificats: number;
  controles: number;
  evaluations?: number;
  alertesRaci?: number | null;
}): Partial<Record<'contacts' | 'contrats' | 'evaluations' | 'responsabilites', CompteOnglet>> {
  const r: ReturnType<typeof comptesOnglets> = {};
  if (o.contacts !== undefined)
    r.contacts = { texte: String(o.contacts), lecteur: pluriel(o.contacts, 'contact', 'contacts'), alerte: false };
  const n = o.certificats + o.controles;
  r.contrats = {
    texte: String(n),
    lecteur: `${pluriel(o.certificats, 'certificat', 'certificats')} et ${pluriel(o.controles, 'contrôle', 'contrôles')}`,
    alerte: false,
  };
  if (o.evaluations !== undefined)
    r.evaluations = {
      texte: String(o.evaluations),
      lecteur: pluriel(o.evaluations, 'évaluation', 'évaluations'),
      alerte: false,
    };
  if (o.alertesRaci)
    r.responsabilites = {
      texte: String(o.alertesRaci),
      lecteur: `${pluriel(o.alertesRaci, 'alerte', 'alertes')} de la matrice RACI`,
      alerte: true,
    };
  return r;
}

/** Pourquoi « Enregistrer la fiche » est grisé (F23) ; null s'il est actif. `reperes` : saisies en cours qui
    s'enregistrent par leur propre bouton (contact). */
export function raisonBlocage(o: {
  aEnregistrer: boolean;
  ficheValide: boolean;
  partiesValides: boolean;
  reperes: readonly string[];
  envoi: boolean;
}): string | null {
  if (o.envoi) return null;
  if (!o.ficheValide) return 'Enregistrement impossible : le nom doit compter au moins 2 caractères.';
  if (o.aEnregistrer && !o.partiesValides)
    return 'Enregistrement impossible : une activité ou un acteur de la matrice RACI n’a pas de libellé.';
  if (o.aEnregistrer) return null;
  if (o.reperes.length) return 'Le contact en cours s’enregistre par son propre bouton, dans l’onglet « Contacts ».';
  return 'Aucune modification à enregistrer.';
}

/** Repère du pied : « Modifications non enregistrées » s'il y a de quoi enregistrer, sinon la saisie en cours (contact),
    sinon rien. */
export function repereFiche(o: { aEnregistrer: boolean; reperes: readonly string[] }): string {
  if (o.aEnregistrer) return 'Modifications non enregistrées';
  return o.reperes[0] ?? '';
}

const normal = (v: string | undefined) => sansAccents((v ?? '').trim()).replace(/\s+/g, ' ');
/** Contrôles types absents de la fiche (F8) : un contrôle type déjà présent (même intitulé, ou même référence non vide)
    n'est pas ajouté une seconde fois. */
export function controlesTypesManquants(
  existants: readonly Pick<ControleFournisseur, 't' | 'ref'>[],
  types: readonly ControleFournisseur[],
): ControleFournisseur[] {
  const intitules = new Set(existants.map((c) => normal(c.t)));
  const references = new Set(existants.map((c) => normal(c.ref)).filter(Boolean));
  return types.filter((t) => !intitules.has(normal(t.t)) && !(normal(t.ref) && references.has(normal(t.ref))));
}

/** Champ visé par une erreur du serveur (F27) : le nom (nom déjà pris, ou nom refusé par la validation) ; null sinon. */
export function champErreurFiche(e: unknown): 'nom' | null {
  if (!(e instanceof ApiError)) return null;
  if (e.status === 409 && /nom/i.test(e.message)) return 'nom';
  if (e.status === 422 && /(^|[—;]\s*)(name|Nom)\s:/.test(e.message)) return 'nom';
  return null;
}

/** Évaluations par le clausier d'un fournisseur (F13), les plus récentes d'abord. */
export function evaluationsClausierDe<T extends { supplier: string; date: string }>(
  liste: readonly T[] | undefined,
  fournisseurId: string,
): T[] {
  return (liste ?? []).filter((e) => e.supplier === fournisseurId).sort((a, b) => b.date.localeCompare(a.date));
}

/** Date AAAA-MM-JJ au format français, sinon la valeur telle quelle (F18). */
export const dateFr = (d: string | null | undefined) => (d && DATE.test(d) ? jourFr(d) : (d ?? ''));
