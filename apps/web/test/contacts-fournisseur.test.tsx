/* Contacts du fournisseur, onglet « Contacts » de la fiche en style « Verre » (ADR 0120) : type en puce, prénom et nom, rôle,
   e-mail en lien mailto:, téléphone en lien tel:, bouton rond « + », modification et retrait selon les droits, onglet dans
   la fiche, champ « Contact » conservé. Personnes et coordonnées fictives, rendu statique sans réseau. */
import { MantineProvider } from '@mantine/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { readFileSync } from 'node:fs';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Action, ContactFournisseur, Module } from '@suivi/shared';
import { cleContacts, ContactsFournisseur } from '../src/pilotage/ContactsFournisseur';

const permissions = new Set<string>();
vi.mock('../src/session', async (original) => ({
  ...(await original<Record<string, unknown>>()),
  useCan: () => (m: Module, a: Action) => permissions.has(`${m}:${a}`),
}));
beforeEach(() => {
  permissions.clear();
  permissions.add('fournisseurs:lire');
});

const contact = (p: Partial<ContactFournisseur> = {}): ContactFournisseur => ({
  id: '00000000-0000-4000-8000-000000000001',
  fournisseurId: 'SUP-001',
  type: 'securite',
  nom: 'Exemple',
  prenom: 'Camille',
  role: 'Responsable sécurité fictif',
  email: 'camille.exemple@example.org',
  telephone: '+33 1 00 00 00 00',
  ordre: 0,
  version: 1,
  creeLe: '2026-12-12T09:00:00.000Z',
  misAJourLe: '2026-12-12T09:00:00.000Z',
  misAJourPar: 'personne.fictive',
  ...p,
});
const html = (contacts: ContactFournisseur[]) => {
  const client = new QueryClient();
  client.setQueryData(cleContacts('SUP-001'), contacts);
  const n: ReactNode = <ContactsFournisseur fournisseurId="SUP-001" nom="Éditeur fictif" />;
  return renderToStaticMarkup(createElement(QueryClientProvider, { client }, createElement(MantineProvider, null, n)));
};

describe('liste des contacts', () => {
  it('type en puce, prénom et nom, rôle, liens mailto: et tel:', () => {
    const h = html([
      contact(),
      contact({
        id: 'c2',
        type: 'technique',
        nom: '',
        prenom: '',
        email: 'support@example.org',
        telephone: '',
        role: '',
      }),
    ]);
    expect(h).toContain('>Sécurité<');
    expect(h).toContain('>Technique<');
    expect(h).toContain('Camille Exemple');
    expect(h).toContain('Responsable sécurité fictif');
    expect(h).toContain('href="mailto:camille.exemple@example.org"');
    expect(h).toContain('href="tel:+33100000000"');
    expect(h).toContain('href="mailto:support@example.org"');
    expect(h.match(/class="fsv-contact"/g)).toHaveLength(2);
    // Contact sans nom : l'e-mail n'est écrit qu'une fois, en lien.
    expect(h.match(/support@example\.org</g)).toHaveLength(1);
  });
  it('aucun contact : message ; lecture seule : ni ajout, ni modification, ni retrait', () => {
    const vide = html([]);
    expect(vide).toContain('Aucun contact enregistré pour ce fournisseur.');
    expect(vide).not.toContain('Ajouter un contact');
    const h = html([contact()]);
    expect(h).not.toContain('Modifier le contact');
    expect(h).not.toContain('Retirer le contact');
  });
  it('droit de modifier : bouton rond « + » et modification ; retrait réservé au droit de supprimer', () => {
    permissions.add('fournisseurs:modifier');
    const h = html([contact()]);
    expect(h).toContain('aria-label="Ajouter un contact"');
    expect(h).toMatch(/class="[^"]*outil-rond/);
    expect(h).toContain('aria-label="Modifier le contact Camille Exemple"');
    expect(h).not.toContain('Retirer le contact');
    permissions.add('fournisseurs:supprimer');
    expect(html([contact()])).toContain('aria-label="Retirer le contact Camille Exemple"');
  });
});

describe('fiche du fournisseur', () => {
  const lire = (f: string) => readFileSync(new URL(`../src/pilotage/${f}`, import.meta.url), 'utf8');
  it('onglet « Contacts » ; le champ texte « Contact » du registre reste, rappelé dans la fiche', () => {
    expect(lire('FicheFournisseurVerre.tsx')).toContain("['contacts', 'Contacts']");
    expect(lire('FicheFournisseurVerre.tsx')).toContain('<ContactsFournisseur fournisseurId={fournisseur.id}');
    expect(lire('Fournisseurs.tsx')).toContain(
      '<RappelContactVerre fournisseurId={fournisseur.id} contactRegistre={contact} />',
    );
    expect(lire('Fournisseurs.tsx')).toMatch(/\n\s+contact,\n/);
  });
  it('modification et retrait avec If-Match sur la version du contact', () => {
    const src = lire('ContactsFournisseur.tsx');
    expect(src).toContain('ifMatch: edition.version');
    expect(src).toContain('ifMatch: c.version');
  });
});
