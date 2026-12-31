/* Logos : règles communes au logo de l'organisation (PUT /api/settings/logo) et au logo des fournisseurs (ADR 0119 ; demande
   du RSSI du 12/12/2026). Formats PNG ou JPEG reconnus par leur signature binaire (jamais par l'extension ni par le type
   annoncé), 256 Ko au plus ; pas de SVG. */
import { z } from 'zod';

/** Taille maximale d'un logo, en octets (256 Ko). */
export const LOGO_OCTETS_MAX = 256 * 1024;

export const LOGO_TYPES = ['image/png', 'image/jpeg'] as const;
export type TypeLogo = (typeof LOGO_TYPES)[number];

/** Signatures binaires reconnues (début du fichier). */
export const LOGO_SIGNATURES: readonly (readonly [TypeLogo, readonly number[]])[] = [
  ['image/png', [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]],
  ['image/jpeg', [0xff, 0xd8, 0xff]],
];

/** Type d'un logo d'après sa signature binaire ; null pour tout autre contenu (SVG, GIF, texte, fichier vide…). */
export function typeLogo(octets: Uint8Array): TypeLogo | null {
  for (const [type, sig] of LOGO_SIGNATURES)
    if (octets.length >= sig.length && sig.every((b, i) => octets[i] === b)) return type;
  return null;
}

/** Message de refus d'un fichier qui n'est ni PNG ni JPEG (identique côté serveur et côté écran). */
export const LOGO_REFUS_FORMAT = 'Logo refusé : seules les images PNG et JPEG sont acceptées.';
/** Message de refus d'un fichier trop lourd, affiché par l'écran avant l'envoi. */
export const LOGO_REFUS_TAILLE = 'Logo refusé : 256 Ko au plus.';

/** Logo d'un fournisseur, sans son contenu (servi à part par GET /api/suppliers/:id/logo). */
export const LogoFournisseur = z.object({
  fournisseurId: z.string(),
  type: z.enum(LOGO_TYPES),
  taille: z.number().int(),
  version: z.number().int(),
  misAJourLe: z.string(),
});
export type LogoFournisseur = z.infer<typeof LogoFournisseur>;
/** Réponse de GET /api/suppliers/logos : les logos des fournisseurs présents au registre (une requête pour toute la liste). */
export const LogosFournisseursReponse = z.array(LogoFournisseur);
export type LogosFournisseursReponse = z.infer<typeof LogosFournisseursReponse>;

/** Adresse de l'image ; le paramètre `v` change à chaque dépôt, pour que le navigateur ne garde pas l'ancienne image. */
export function urlLogoFournisseur(l: Pick<LogoFournisseur, 'fournisseurId' | 'version' | 'misAJourLe'>): string {
  const v = `${l.version}-${Date.parse(l.misAJourLe) || 0}`;
  return `/api/suppliers/${encodeURIComponent(l.fournisseurId)}/logo?v=${v}`;
}
