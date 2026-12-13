/* Contacts des fournisseurs (ADR 0120) : types, bornes, e-mail, téléphone, au moins un nom ou un e-mail, modification
   partielle, liens mailto et tel. Personnes et coordonnées fictives (example.org, numéros fictifs). */
import { describe, expect, it } from 'vitest';
import {
  CONTACT_BORNES,
  CONTACT_REFUS_VIDE,
  CONTACT_TYPES,
  CONTACT_TYPES_LIBELLES,
  ContactFournisseurBody,
  ContactFournisseurModification,
  ContactsFournisseurReponse,
  lienTelephone,
  nomContact,
} from '../src/index.js';

const valide = {
  type: 'securite',
  nom: 'Exemple',
  prenom: 'Camille',
  role: 'Responsable sécurité fictif',
  email: 'camille.exemple@example.org',
  telephone: '+33 1 00 00 00 00',
};

describe('contact saisi', () => {
  it('six types, chacun libellé', () => {
    expect(CONTACT_TYPES).toEqual(['technique', 'commercial', 'contractuel', 'securite', 'facturation', 'autre']);
    for (const t of CONTACT_TYPES) expect(CONTACT_TYPES_LIBELLES[t]).toBeTruthy();
    expect(CONTACT_TYPES_LIBELLES.securite).toBe('Sécurité');
  });
  it('accepte un contact complet, retire les espaces superflus', () => {
    expect(ContactFournisseurBody.parse({ ...valide, nom: '  Exemple ' })).toEqual(valide);
  });
  it('champs facultatifs vides par défaut ; un nom seul ou un e-mail seul suffit', () => {
    expect(ContactFournisseurBody.parse({ type: 'autre', nom: 'Exemple' })).toEqual({
      type: 'autre',
      nom: 'Exemple',
      prenom: '',
      role: '',
      email: '',
      telephone: '',
    });
    expect(ContactFournisseurBody.safeParse({ type: 'technique', email: 'support@example.org' }).success).toBe(true);
  });
  it('refuse un contact sans nom ni e-mail', () => {
    const r = ContactFournisseurBody.safeParse({ type: 'technique', prenom: 'Camille', telephone: '01 00 00 00 00' });
    expect(r.success).toBe(false);
    expect(r.error?.issues.map((i) => i.message)).toContain(CONTACT_REFUS_VIDE);
    expect(ContactFournisseurBody.safeParse({ type: 'technique', nom: '   ', email: ' ' }).success).toBe(false);
  });
  it('refuse un type inconnu, un champ inconnu, un e-mail invalide', () => {
    expect(ContactFournisseurBody.safeParse({ ...valide, type: 'juridique' }).success).toBe(false);
    expect(ContactFournisseurBody.safeParse({ ...valide, notes: 'x' }).success).toBe(false);
    for (const email of ['pas-une-adresse', 'a@', '@example.org', 'a b@example.org'])
      expect(ContactFournisseurBody.safeParse({ ...valide, email }).success, email).toBe(false);
  });
  it('téléphone : chiffres, espaces, +, points, tirets et parenthèses seulement', () => {
    for (const telephone of ['01 00 00 00 00', '+33 (0)1.00.00.00.00', '01-00-00-00-00', ''])
      expect(ContactFournisseurBody.safeParse({ ...valide, telephone }).success, telephone).toBe(true);
    for (const telephone of ['01 00 00 00 00 poste 12', 'tel:0100000000', '<script>', '01;00'])
      expect(ContactFournisseurBody.safeParse({ ...valide, telephone }).success, telephone).toBe(false);
  });
  it('longueurs bornées, caractères de contrôle refusés', () => {
    expect(ContactFournisseurBody.safeParse({ ...valide, nom: 'x'.repeat(CONTACT_BORNES.nom) }).success).toBe(true);
    for (const [champ, n] of [
      ['nom', CONTACT_BORNES.nom],
      ['prenom', CONTACT_BORNES.prenom],
      ['role', CONTACT_BORNES.role],
      ['telephone', CONTACT_BORNES.telephone],
    ] as const)
      expect(
        ContactFournisseurBody.safeParse({
          ...valide,
          [champ]: champ === 'telephone' ? '1'.repeat(n + 1) : 'x'.repeat(n + 1),
        }).success,
        champ,
      ).toBe(false);
    const long = `${'a'.repeat(CONTACT_BORNES.email)}@example.org`;
    expect(ContactFournisseurBody.safeParse({ ...valide, email: long }).success).toBe(false);
    expect(ContactFournisseurBody.safeParse({ ...valide, nom: 'Exem\u0000ple' }).success).toBe(false);
    expect(ContactFournisseurBody.safeParse({ ...valide, role: 'ligne\nsuivante' }).success).toBe(false);
  });
});

describe('modification partielle', () => {
  it('seuls les champs envoyés, sans valeur par défaut ; champ inconnu refusé', () => {
    expect(ContactFournisseurModification.parse({ telephone: ' 01 00 00 00 00 ' })).toEqual({
      telephone: '01 00 00 00 00',
    });
    expect(ContactFournisseurModification.parse({})).toEqual({});
    expect(ContactFournisseurModification.safeParse({ fournisseurId: 'SUP-001' }).success).toBe(false);
    expect(ContactFournisseurModification.safeParse({ email: 'invalide' }).success).toBe(false);
  });
});

describe('affichage', () => {
  it('nom affiché, lien tel', () => {
    expect(nomContact({ prenom: 'Camille', nom: 'Exemple', email: '' })).toBe('Camille Exemple');
    expect(nomContact({ prenom: '', nom: '', email: 'support@example.org' })).toBe('support@example.org');
    expect(lienTelephone('+33 (0)1.00.00.00.00')).toBe('tel:+330100000000');
    expect(lienTelephone('01 00 00 00 00')).toBe('tel:0100000000');
    expect(lienTelephone('')).toBeNull();
    expect(lienTelephone(' - ')).toBeNull();
  });
  it('contrat de la réponse', () => {
    const c = {
      id: '00000000-0000-4000-8000-000000000001',
      fournisseurId: 'SUP-001',
      ...valide,
      ordre: 1,
      version: 1,
      creeLe: '2026-12-12T09:00:00.000Z',
      misAJourLe: '2026-12-12T09:00:00.000Z',
      misAJourPar: 'personne.fictive',
    };
    expect(ContactsFournisseurReponse.parse([c])).toEqual([c]);
    expect(ContactsFournisseurReponse.safeParse([{ ...c, type: 'juridique' }]).success).toBe(false);
  });
});
