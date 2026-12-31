/* Contacts des fournisseurs (ADR 0120 ; demande du RSSI du 12/12/2026). Plusieurs contacts par fournisseur du registre,
   chacun typé (technique, commercial, contractuel, sécurité, facturation, autre). Données personnelles : champs limités au
   nécessaire (nom, prénom, rôle, e-mail, téléphone professionnels), longueurs bornées, aucun texte libre long. Les mêmes
   bornes sont contrôlées par la base (migration 110). Au moins un nom ou un e-mail par contact. */
import { z } from 'zod';

export const CONTACT_TYPES = ['technique', 'commercial', 'contractuel', 'securite', 'facturation', 'autre'] as const;
export type TypeContact = (typeof CONTACT_TYPES)[number];
export const CONTACT_TYPES_LIBELLES: Record<TypeContact, string> = {
  technique: 'Technique',
  commercial: 'Commercial',
  contractuel: 'Contractuel',
  securite: 'Sécurité',
  facturation: 'Facturation',
  autre: 'Autre',
};

/** Bornes des champs (caractères) et nombre de contacts par fournisseur. */
export const CONTACT_BORNES = {
  nom: 100,
  prenom: 100,
  role: 100,
  email: 200,
  telephone: 40,
  parFournisseur: 50,
} as const;

/** Téléphone : chiffres, espaces, « + », points, tirets et parenthèses seulement (même règle dans la base). */
export const CONTACT_TELEPHONE_RE = /^[0-9 +().-]*$/;
/** Message de refus quand ni le nom ni l'e-mail ne sont renseignés. */
export const CONTACT_REFUS_VIDE = 'Indiquez au moins un nom ou une adresse e-mail.';

// eslint-disable-next-line no-control-regex
const sansControle = (s: string) => !/[\u0000-\u001f\u007f-\u009f]/.test(s);
const texte = (max: number) =>
  z.string().trim().max(max, `${max} caractères au plus.`).refine(sansControle, 'Caractère non autorisé.');

const champs = {
  type: z.enum(CONTACT_TYPES),
  nom: texte(CONTACT_BORNES.nom),
  prenom: texte(CONTACT_BORNES.prenom),
  role: texte(CONTACT_BORNES.role),
  email: z
    .string()
    .trim()
    .pipe(
      z.union([
        z.literal(''),
        z.email('Adresse e-mail invalide.').max(CONTACT_BORNES.email, `${CONTACT_BORNES.email} caractères au plus.`),
      ]),
    ),
  telephone: z
    .string()
    .trim()
    .max(CONTACT_BORNES.telephone, `${CONTACT_BORNES.telephone} caractères au plus.`)
    .regex(CONTACT_TELEPHONE_RE, 'Téléphone : chiffres, espaces, +, points, tirets et parenthèses seulement.'),
};

const auMoinsNomOuEmail = (c: { nom: string; email: string }) => c.nom !== '' || c.email !== '';

/** Contact saisi (création, ou contact complet après fusion d'une modification). */
export const ContactFournisseurBody = z
  .object({
    type: champs.type,
    nom: champs.nom.default(''),
    prenom: champs.prenom.default(''),
    role: champs.role.default(''),
    email: champs.email.default(''),
    telephone: champs.telephone.default(''),
  })
  .strict()
  .refine(auMoinsNomOuEmail, { message: CONTACT_REFUS_VIDE, path: ['nom'] });
export type ContactFournisseurBody = z.infer<typeof ContactFournisseurBody>;

/** Modification (PATCH, If-Match) : seuls les champs envoyés changent ; le contact obtenu est revalidé en entier. */
export const ContactFournisseurModification = z
  .object({
    type: champs.type,
    nom: champs.nom,
    prenom: champs.prenom,
    role: champs.role,
    email: champs.email,
    telephone: champs.telephone,
  })
  .partial()
  .strict();
export type ContactFournisseurModification = z.infer<typeof ContactFournisseurModification>;

export const ContactFournisseur = z.object({
  id: z.string(),
  fournisseurId: z.string(),
  type: z.enum(CONTACT_TYPES),
  nom: z.string(),
  prenom: z.string(),
  role: z.string(),
  email: z.string(),
  telephone: z.string(),
  ordre: z.number().int(),
  version: z.number().int(),
  creeLe: z.string(),
  misAJourLe: z.string(),
  misAJourPar: z.string(),
});
export type ContactFournisseur = z.infer<typeof ContactFournisseur>;
export const ContactsFournisseurReponse = z.array(ContactFournisseur);
export type ContactsFournisseurReponse = z.infer<typeof ContactsFournisseurReponse>;

/** « Prénom Nom », ou l'e-mail à défaut de nom. */
export function nomContact(c: Pick<ContactFournisseur, 'prenom' | 'nom' | 'email'>): string {
  return [c.prenom, c.nom].filter(Boolean).join(' ') || c.email;
}

/** Adresse tel: d'un numéro saisi (espaces, points, tirets et parenthèses retirés) ; null si aucun chiffre. */
export function lienTelephone(telephone: string): string | null {
  const n = telephone.replace(/[\s().-]/g, '');
  return /\d/.test(n) ? `tel:${n}` : null;
}
