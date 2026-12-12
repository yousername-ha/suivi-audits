/* Logos (logo de l'organisation et logo des fournisseurs, ADR 0119) : formats reconnus par leur signature binaire, taille
   maximale, adresse versionnée de l'image. Octets fictifs. */
import { describe, expect, it } from 'vitest';
import { LOGO_OCTETS_MAX, LogosFournisseursReponse, typeLogo, urlLogoFournisseur } from '../src/index.js';

describe('typeLogo', () => {
  it('reconnaît PNG et JPEG par leur signature', () => {
    expect(typeLogo(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]))).toBe('image/png');
    expect(typeLogo(new Uint8Array([0xff, 0xd8, 0xff, 0xdb]))).toBe('image/jpeg');
  });
  it('refuse SVG, GIF, une signature tronquée et un contenu vide', () => {
    const enc = new TextEncoder();
    expect(typeLogo(enc.encode('<svg xmlns="http://www.w3.org/2000/svg"/>'))).toBeNull();
    expect(typeLogo(enc.encode('GIF89a'))).toBeNull();
    expect(typeLogo(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBeNull();
    expect(typeLogo(new Uint8Array([0xff, 0xd8]))).toBeNull();
    expect(typeLogo(new Uint8Array())).toBeNull();
  });
  it('256 Ko au plus, comme le logo de l’organisation', () => {
    expect(LOGO_OCTETS_MAX).toBe(262144);
  });
});

describe('liste des logos des fournisseurs', () => {
  it('contrat de la réponse et adresse versionnée (identifiant encodé)', () => {
    const l = {
      fournisseurId: 'SUP 001',
      type: 'image/png',
      taille: 70,
      version: 3,
      misAJourLe: '2026-12-12T09:00:00.000Z',
    };
    expect(LogosFournisseursReponse.parse([l])).toEqual([l]);
    expect(LogosFournisseursReponse.safeParse([{ ...l, type: 'image/svg+xml' }]).success).toBe(false);
    expect(urlLogoFournisseur(l)).toBe(`/api/suppliers/SUP%20001/logo?v=3-${Date.parse(l.misAJourLe)}`);
  });
});
