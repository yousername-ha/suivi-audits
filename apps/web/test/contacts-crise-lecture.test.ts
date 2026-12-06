/* Contacts de crise en lecture d'abord (critique du 06/12/2026, F11) : tableau sans champ de saisie, liens « tel: » et
   « mailto: », « Modifier » réservé au droit de modification, saisie dans une fenêtre qui n'écrit rien avant « Enregistrer »,
   suppression dans la fenêtre et alerte des contacts clés sans téléphone. Données fictives. */
import { MantineProvider } from '@mantine/core';
import type { ContactCrise, ContactCriseCompte } from '@suivi/shared';
import { readFileSync } from 'node:fs';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import {
  AlerteContactsCles,
  CONTACT_VIDE,
  FormulaireContactCrise,
  TableauContactsCrise,
  contactValide,
  contactsClesSansTelephone,
  enregistrerContact,
  lienTelephone,
  modificationsContact,
  nomContact,
} from '../src/incidents/ContactsCriseLecture';

const rendre = (n: ReactNode) =>
  renderToStaticMarkup(
    createElement(
      MemoryRouter,
      null,
      createElement(MantineProvider, { withCssVariables: false, withGlobalClasses: false }, n),
    ),
  );
const contact = (c: Partial<ContactCrise> = {}): ContactCrise => ({
  rang: 0,
  smsi: '',
  createdAt: '2026-12-01T08:00:00.000Z',
  name: 'Astreinte fictive',
  org: 'Établissement fictif',
  role: 'Directeur de garde',
  phone: '01 99 00 00 01',
  phone2: '',
  email: 'astreinte@exemple.invalid',
  avail: 'Nuits et week-ends',
  notes: 'Note fictive',
  key: true,
  ...c,
});
const compte = (c: Partial<ContactCriseCompte> = {}): ContactCriseCompte => ({
  userId: 'u1',
  nom: 'Compte fictif',
  courriel: 'compte@exemple.invalid',
  role: 'Cellule',
  phone: '',
  phone2: '',
  avail: '',
  key: true,
  ...c,
});
const rien = () => undefined;

describe('tableau en lecture', () => {
  const contacts = [
    contact(),
    contact({ rang: 1, name: '', org: 'Hébergeur fictif', phone: '', email: '', key: false, avail: '' }),
  ];
  it('nom, marque « clé », rôle et organisation, téléphone en lien tel:, courriel en mailto:, disponibilité, sans champ', () => {
    const html = rendre(createElement(TableauContactsCrise, { contacts, modifiable: true, onModifier: rien }));
    expect(html).not.toMatch(/<input|<textarea/);
    expect(html).toContain('Astreinte fictive');
    expect(html).toContain('>Clé<');
    expect(html).toContain('Directeur de garde');
    expect(html).toContain('Établissement fictif');
    expect(html).toContain('href="tel:0199000001"');
    expect(html).toContain('href="mailto:astreinte@exemple.invalid"');
    expect(html).toContain('astreinte@<wbr/>exemple.invalid');
    expect(html).toContain('Nuits et week-ends');
    // Fournisseur ajouté depuis le registre : l'organisation tient lieu de nom.
    expect(html).toContain('Hébergeur fictif');
    expect(html).not.toContain('Contact sans nom');
    expect(html.match(/>Modifier</g)?.length).toBe(2);
    expect(html).toContain('aria-label="Modifier le contact Astreinte fictive"');
    // Supprimer n'est plus sur la ligne.
    expect(html).not.toContain('Supprimer');
  });
  it('en lecture seule : ni colonne Actions ni « Modifier »', () => {
    const html = rendre(createElement(TableauContactsCrise, { contacts, modifiable: false, onModifier: rien }));
    expect(html).not.toContain('Modifier');
    expect(html).not.toContain('>Actions<');
    expect(
      rendre(createElement(TableauContactsCrise, { contacts: [], modifiable: false, onModifier: rien })),
    ).toContain('colSpan="5"');
  });
  it('liens d’appel sans espaces ni points', () => {
    expect(lienTelephone('01 99.00 00 01')).toBe('tel:0199000001');
  });
});

describe('alerte des contacts clés sans téléphone', () => {
  it('compte les contacts clés sans aucun numéro (comptes de la plateforme compris), avec leurs noms', () => {
    const noms = contactsClesSansTelephone(
      [
        contact({ phone: '', phone2: '' }),
        contact({ name: 'Avec second numéro', phone: '', phone2: '06 39 98 00 01' }),
        contact({ name: 'Pas clé', phone: '', key: false }),
        contact({ name: '', org: 'Hébergeur fictif', phone: ' ' }),
      ],
      [compte(), compte({ nom: 'Compte joignable', phone: '01 99 00 00 09' }), compte({ nom: 'Non clé', key: false })],
    );
    expect(noms).toEqual(['Astreinte fictive', 'Hébergeur fictif', 'Compte fictif (compte de la plateforme)']);
  });
  it('couleur d’alerte seulement s’il y en a', () => {
    const trois = rendre(createElement(AlerteContactsCles, { noms: ['A fictif', 'B fictif', 'C fictif'] }));
    expect(trois).toContain('3 contacts clés sans téléphone');
    expect(trois).toContain('A fictif, B fictif, C fictif.');
    expect(trois).toContain('role="alert"');
    expect(trois).toMatch(/--alert-color|data-color|orange/);
    expect(trois).not.toMatch(/gray/);
    const un = rendre(createElement(AlerteContactsCles, { noms: ['A fictif'] }));
    expect(un).toContain('1 contact clé sans téléphone');
    const zero = rendre(createElement(AlerteContactsCles, { noms: [] }));
    expect(zero).toContain('0 contact clé sans téléphone');
    expect(zero).toContain('role="status"');
    expect(zero).not.toMatch(/orange/);
    const src = readFileSync(new URL('../src/incidents/ContactsCriseLecture.tsx', import.meta.url), 'utf8');
    expect(src).toContain("color={n > 0 ? 'orange' : 'gray'}");
    const page = readFileSync(new URL('../src/incidents/Crise.tsx', import.meta.url), 'utf8');
    expect(page).toContain(
      '<AlerteContactsCles noms={contactsClesSansTelephone(d.etat.contacts, d.contactsComptes ?? [])} />',
    );
  });
});

describe('saisie dans une fenêtre', () => {
  const espion = () => {
    const appels: [string, string, unknown][] = [];
    const agir = async <R>(m: string, c: string, b?: unknown): Promise<R | undefined> => {
      appels.push([m, c, b]);
      return (m === 'POST' ? { id: '7' } : {}) as R;
    };
    return { appels, agir };
  };
  it('tous les champs de l’ancienne ligne, Enregistrer et Annuler ; Supprimer seulement pour un contact existant et avec le droit', () => {
    const props = {
      valeurs: { ...CONTACT_VIDE, name: 'Astreinte fictive' },
      envoi: false,
      onChange: rien,
      onEnregistrer: rien,
      onAnnuler: rien,
      onSupprimer: rien,
    };
    const html = rendre(createElement(FormulaireContactCrise, { ...props, nouveau: false, supprimable: true }));
    for (const l of ['Nom', 'Organisation', 'Rôle', 'Téléphone', 'Téléphone 2', 'Courriel', 'Disponibilité', 'Notes'])
      expect(html).toContain(`${l}</label>`);
    expect(html).toContain('Contact clé');
    expect(html).toContain('Enregistrer');
    expect(html).toContain('Annuler');
    expect(html).toContain('Supprimer le contact');
    expect(rendre(createElement(FormulaireContactCrise, { ...props, nouveau: true, supprimable: true }))).not.toContain(
      'Supprimer',
    );
    expect(
      rendre(createElement(FormulaireContactCrise, { ...props, nouveau: false, supprimable: false })),
    ).not.toContain('Supprimer');
  });
  it('n’écrit rien avant « Enregistrer » ; seuls les champs modifiés partent ; un ajout crée puis complète', async () => {
    const avant = { ...CONTACT_VIDE, name: 'Astreinte fictive', phone: '01 99 00 00 01' };
    expect(modificationsContact(avant, { ...avant })).toEqual({});
    expect(modificationsContact(avant, { ...avant, phone: ' 01 99 00 00 02 ', key: true })).toEqual({
      phone: '01 99 00 00 02',
      key: true,
    });
    const a = espion();
    expect(await enregistrerContact(a.agir, 3, avant, { ...avant }, {})).toBe(true);
    expect(await enregistrerContact(a.agir, null, CONTACT_VIDE, CONTACT_VIDE, {})).toBe(false);
    expect(a.appels).toEqual([]);
    expect(await enregistrerContact(a.agir, 3, avant, { ...avant, avail: 'Heures ouvrées' }, {})).toBe(true);
    expect(a.appels).toEqual([['PATCH', '/api/crise/contacts/3', { avail: 'Heures ouvrées' }]]);
    const b = espion();
    const smsi = { smsi: '00000000-0000-4000-8000-000000000001' };
    expect(
      await enregistrerContact(
        b.agir,
        null,
        CONTACT_VIDE,
        { ...CONTACT_VIDE, name: 'Nouveau fictif', key: true },
        smsi,
      ),
    ).toBe(true);
    expect(b.appels).toEqual([
      ['POST', '/api/crise/contacts', smsi],
      ['PATCH', '/api/crise/contacts/7', { name: 'Nouveau fictif', key: true }],
    ]);
    expect(contactValide({ name: '', org: 'Hébergeur fictif' })).toBe(true);
    expect(contactValide({ name: ' ', org: '' })).toBe(false);
    expect(nomContact({ name: '', org: '' })).toBe('Contact sans nom');
  });
  it('la page n’écrit plus au clic sur « Ajouter un contact » ; la fenêtre se ferme sans écrire (Annuler, croix, Échap)', () => {
    const page = readFileSync(new URL('../src/incidents/Crise.tsx', import.meta.url), 'utf8');
    expect(page).toContain("<Button onClick={() => setCible('nouveau')}>Ajouter un contact</Button>");
    expect(page).not.toContain("agir('POST', '/api/crise/contacts', corps)");
    expect(page).toMatch(/\{modifiable && \(\s*<FenetreContactCrise/);
    const src = readFileSync(new URL('../src/incidents/ContactsCriseLecture.tsx', import.meta.url), 'utf8');
    expect(src).toContain('onClose={onFermer}');
    expect(src).toContain('onAnnuler={onFermer}');
    expect(src).not.toMatch(/closeOnEscape=\{false\}/);
    expect(src).toContain('lockScroll={false}');
  });
});
