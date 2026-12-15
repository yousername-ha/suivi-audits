/* Fiche du fournisseur en style « Verre », critique de la fenêtre, lot 2 (décision du RSSI du 13/12/2026, « tout ») :
   accessibilité de la fenêtre (titre sans boutons, en-tête sans repère « banner », corps hors tabulation), bande de
   synthèse, compteurs des onglets, onglet « Contrôles et certificats », formulaire de l'onglet « Fiche », raison d'un
   enregistrement impossible, contrôles types sans doublon, erreur placée sur le champ, SSO, MFA et HDS réglables, bandeau
   MFA limité aux services SaaS. Données fictives, rendu statique sans réseau ni base. */
import { MantineProvider } from '@mantine/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { readFileSync } from 'node:fs';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Action, Module } from '@suivi/shared';
import { ApiError } from '../src/api';
import { AIDES_FICHE_FOURNISSEUR } from '../src/help';
import { etatParties } from '../src/pilotage/edition-fiche';
import {
  champErreurFiche,
  comptesOnglets,
  controlesTypesManquants,
  dateFr,
  echeanceCertificats,
  evaluationsClausierDe,
  raisonBlocage,
  repereFiche,
  syntheseFiche,
} from '../src/pilotage/fiche-fournisseur-synthese';
import { corpsFiche, ficheModifiee, saisieDe } from '../src/pilotage/fiche-fournisseur-saisie';
import { FicheFournisseurVerre, TitreFicheVerre } from '../src/pilotage/FicheFournisseurVerre';
import type { Fournisseur } from '../src/pilotage/fournisseurs-types';

const permissions = new Set<string>();
vi.mock('../src/session', async (original) => ({
  ...(await original<Record<string, unknown>>()),
  useCan: () => (m: Module, a: Action) => permissions.has(`${m}:${a}`),
}));
beforeEach(() => {
  permissions.clear();
  permissions.add('fournisseurs:lire');
  permissions.add('fournisseurs:modifier');
});

const lire = (f: string) => readFileSync(new URL(`../src/pilotage/${f}`, import.meta.url), 'utf8');
const css = readFileSync(new URL('../../../packages/ui/src/verre.css', import.meta.url), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\s+/g, ' ');
const html = (n: ReactNode) =>
  renderToStaticMarkup(
    createElement(
      QueryClientProvider,
      { client: new QueryClient() },
      createElement(MantineProvider, {
        withCssVariables: false,
        withGlobalClasses: false,
        children: createElement(MemoryRouter, null, n),
      }),
    ),
  );

const fournisseur = (p: Partial<Fournisseur> = {}): Fournisseur => ({
  id: 'SUP-001',
  name: 'Éditeur fictif',
  saas: true,
  rattachement: 'Direction fictive',
  contact: 'contact@exemple.invalid',
  notes: '',
  sso: 'Oui',
  bastion: 'En cours',
  mfa: 'Non',
  critical: 'Oui',
  hds: 'N/A',
  certs: [{ type: 'ISO 27001', validUntil: '2027-01-01' }],
  controls: [{ id: 'ctl-1', t: 'Revue fictive', freq: 12 }],
  certificateState: ['', ''] as unknown as Fournisseur['certificateState'],
  controlSummary: { enRetard: 0, aRealiser: 0, nonConformes: 0, total: 0, prochain: null },
  current: null,
  toReview: false,
  scopes: [],
  criteria: [],
  sourceSha: 'a'.repeat(64),
  ...p,
});
const evaluation = { id: 'e1', evaluatedAt: '2026-10-03', evaluator: 'personne.fictive', nextReviewAt: null };
const courante = { ...evaluation, items: 2, meets: 2, notMeets: 0, notAssessed: 0 };

describe('bande de synthèse (F17)', () => {
  it('évaluation, criticité, SaaS, HDS, MFA, SSO, contacts, certificat, matrice RACI', () => {
    const s = syntheseFiche(fournisseur(), { contacts: 2, alertesRaci: 1, aujourdhui: '2026-12-13' });
    expect(s.map((x) => x.cle)).toEqual([
      'evaluation',
      'criticite',
      'saas',
      'hds',
      'mfa',
      'sso',
      'contacts',
      'certificat',
      'raci',
    ]);
    expect(s.map((x) => x.libelle)).toEqual([
      'Non évalué',
      'Critique',
      'SaaS',
      'HDS',
      'MFA',
      'SSO',
      '2 contacts',
      'Certificat jusqu’au 01/01/2027',
      'RACI : 1 activité à revoir',
    ]);
    expect(s.find((x) => x.cle === 'mfa')).toMatchObject({ signe: '✕', texte: 'non', ton: 'bad' });
    expect(s.find((x) => x.cle === 'hds')).toMatchObject({ signe: '—', texte: 'sans objet', ton: 'neutral' });
    expect(s.find((x) => x.cle === 'certificat')?.ton).toBe('warn');
  });
  it('évalué, à réévaluer, données pas encore lues, aucune matrice', () => {
    const ok = syntheseFiche(fournisseur({ current: courante, critical: 'Non', saas: false }), {
      alertesRaci: null,
      aujourdhui: '2026-12-13',
    });
    expect(ok[0]).toEqual({ cle: 'evaluation', libelle: 'Évalué le 03/10/2026', ton: 'good' });
    expect(ok.map((x) => x.libelle)).toContain('Non critique');
    expect(ok.map((x) => x.libelle)).toContain('Hors SaaS');
    expect(ok.map((x) => x.libelle)).toContain('Pas de matrice RACI');
    expect(ok.map((x) => x.cle)).not.toContain('contacts');
    const due = syntheseFiche(fournisseur({ current: courante, toReview: true }), {
      contacts: 0,
      alertesRaci: 0,
      aujourdhui: '2026-12-13',
    });
    expect(due[0]).toMatchObject({ libelle: 'À réévaluer (évalué le 03/10/2026)', ton: 'bad' });
    expect(due.map((x) => x.libelle)).toContain('Aucun contact');
    expect(due.map((x) => x.libelle)).toContain('RACI conforme');
  });
  it('prochaine échéance de certificat : la plus proche, expiré en premier ; sans date ; sans certificat', () => {
    const f = fournisseur({
      certs: [
        { type: 'HDS', validUntil: '2028-01-01' },
        { type: 'ISO 27001', validUntil: '2026-01-01' },
      ],
    });
    expect(echeanceCertificats(f, '2026-12-13')).toEqual({
      cle: 'certificat',
      libelle: 'Certificat expiré le 01/01/2026',
      ton: 'bad',
    });
    expect(echeanceCertificats(fournisseur({ certs: [{ type: 'HDS' }] }), '2026-12-13').libelle).toBe(
      'Date de certificat à saisir',
    );
    expect(
      echeanceCertificats(
        fournisseur({ certs: [], certificateState: ['À fournir', 'bad'] as Fournisseur['certificateState'] }),
        '2026-12-13',
      ),
    ).toMatchObject({ libelle: 'Certificat à fournir', ton: 'warn' });
    expect(echeanceCertificats(fournisseur({ certs: [] }), '2026-12-13').libelle).toBe('Aucun certificat');
    expect(echeanceCertificats(fournisseur(), '2026-06-01')).toMatchObject({ ton: 'good' });
  });
  it('rendu : pastilles en liste, signe d’accès lu en toutes lettres', () => {
    const h = html(
      <FicheFournisseurVerre
        fournisseur={fournisseur()}
        modifiable
        ongletInitial="fiche"
        erreur={null}
        identite={null}
        certificats={null}
        controles={null}
        nombreCertificats={1}
        nombreControles={1}
        criteres={null}
        historique={null}
        ficheModifiee={false}
        ficheValide
        enregistrerFiche={() => Promise.resolve(true)}
        onEvaluer={() => {}}
        onDone={() => {}}
        onEnregistre={() => {}}
      />,
    );
    expect(h).toContain('<ul class="fsv-synthese" aria-label="Synthèse du fournisseur">');
    expect(h).toMatch(/MFA <span aria-hidden="true">✕<\/span><span class="[^"]*"> : non<\/span>/);
    expect(h).toContain('<button type="button">Non évalué</button>');
    expect(h).not.toContain('SSO <span aria-hidden="true">');
    expect(h).not.toContain('<span aria-hidden="true">0</span>');
    expect(h).not.toContain('fsv-fiche__puces');
  });
});

describe('onglets (F6, F16)', () => {
  const rendu = (modifiable = true) =>
    html(
      <FicheFournisseurVerre
        fournisseur={fournisseur()}
        modifiable={modifiable}
        ongletInitial="fiche"
        erreur={null}
        identite={<input aria-label="Champ fictif" />}
        certificats={null}
        controles={null}
        nombreCertificats={1}
        nombreControles={2}
        criteres={null}
        historique={null}
        ficheModifiee={false}
        ficheValide
        enregistrerFiche={() => Promise.resolve(true)}
        onEvaluer={() => {}}
        onDone={() => {}}
        onEnregistre={() => {}}
      />,
    );
  it('« Contrôles et certificats » remplace « Contrats », avec le nombre de certificats et de contrôles', () => {
    const h = rendu();
    expect(h).toContain('Contrôles et certificats');
    expect(h).not.toMatch(/>Contrats</);
    expect(h).toMatch(/<span aria-hidden="true">3<\/span><span class="[^"]*"> \(1 certificat et 2 contrôles\)<\/span>/);
  });
  it('compteurs : contacts, évaluations (natives et par le clausier), alertes RACI au ton « attention »', () => {
    expect(comptesOnglets({ contacts: 2, certificats: 0, controles: 1, evaluations: 3, alertesRaci: 2 })).toEqual({
      contacts: { texte: '2', lecteur: '2 contacts', alerte: false },
      contrats: { texte: '1', lecteur: '0 certificat et 1 contrôle', alerte: false },
      evaluations: { texte: '3', lecteur: '3 évaluations', alerte: false },
      responsabilites: { texte: '2', lecteur: '2 alertes de la matrice RACI', alerte: true },
    });
    // Données pas encore lues ou matrice sans alerte : pas de compteur.
    expect(comptesOnglets({ certificats: 0, controles: 0, alertesRaci: 0 })).toEqual({
      contrats: { texte: '0', lecteur: '0 certificat et 0 contrôle', alerte: false },
    });
  });
  it('évaluations par le clausier du fournisseur, les plus récentes d’abord', () => {
    const l = evaluationsClausierDe(
      [
        { id: 'a', supplier: 'SUP-001', date: '2026-01-02' },
        { id: 'b', supplier: 'SUP-002', date: '2026-05-02' },
        { id: 'c', supplier: 'SUP-001', date: '2026-09-02' },
      ],
      'SUP-001',
    );
    expect(l.map((e) => e.id)).toEqual(['c', 'a']);
    expect(evaluationsClausierDe(undefined, 'SUP-001')).toEqual([]);
    expect(lire('FicheFournisseurVerre.tsx')).toContain("queryKey: ['evaluations-clausier'],");
  });
  it('onglet « Fiche » dans un formulaire ; le bouton du pied le soumet (Entrée enregistre)', () => {
    const h = rendu();
    const id = /<form id="([^"]+)" class="fsv-onglet"/.exec(h)?.[1];
    expect(id).toBeTruthy();
    const bouton = /<button[^>]*fiche-enregistrer[^>]*>/.exec(h)?.[0] ?? '';
    expect(bouton).toContain('type="submit"');
    expect(bouton).toContain(`form="${id}"`);
    // Une seule soumission à la fois : verrou posé avant tout rendu.
    const src = lire('FicheFournisseurVerre.tsx');
    expect(src).toContain('if (enCours.current || !enregistrable) return;');
  });
});

describe('pied : raison d’un enregistrement impossible et repère (F23, lot 1 laissé)', () => {
  it('raisons dans l’ordre : nom, matrice RACI, contact en cours, rien à enregistrer', () => {
    const base = { aEnregistrer: true, ficheValide: true, partiesValides: true, reperes: [], envoi: false };
    expect(raisonBlocage(base)).toBeNull();
    expect(raisonBlocage({ ...base, ficheValide: false })).toMatch(/au moins 2 caractères/);
    expect(raisonBlocage({ ...base, partiesValides: false })).toMatch(/matrice RACI/);
    expect(raisonBlocage({ ...base, aEnregistrer: false, reperes: ['Contact en cours de saisie'] })).toMatch(
      /onglet « Contacts »/,
    );
    expect(raisonBlocage({ ...base, aEnregistrer: false })).toBe('Aucune modification à enregistrer.');
    expect(raisonBlocage({ ...base, aEnregistrer: false, envoi: true })).toBeNull();
  });
  it('seul un contact en cours : le repère le dit, au lieu de « Modifications non enregistrées »', () => {
    const e = etatParties({ contact: { modifie: true, valide: true, repere: 'Contact en cours de saisie' } });
    expect(e.reperes).toEqual(['Contact en cours de saisie']);
    expect(repereFiche({ aEnregistrer: e.aEnregistrer.length > 0, reperes: e.reperes })).toBe(
      'Contact en cours de saisie',
    );
    expect(repereFiche({ aEnregistrer: true, reperes: e.reperes })).toBe('Modifications non enregistrées');
    expect(repereFiche({ aEnregistrer: false, reperes: [] })).toBe('');
    expect(lire('ContactsFournisseur.tsx')).toContain("{ repere: 'Contact en cours de saisie' }");
  });
  it('rendu : raison visible et reliée au bouton grisé', () => {
    const h = html(
      <FicheFournisseurVerre
        fournisseur={fournisseur()}
        modifiable
        ongletInitial="fiche"
        erreur={null}
        identite={null}
        certificats={null}
        controles={null}
        nombreCertificats={0}
        nombreControles={0}
        criteres={null}
        historique={null}
        ficheModifiee
        ficheValide={false}
        enregistrerFiche={() => Promise.resolve(true)}
        onEvaluer={() => {}}
        onDone={() => {}}
        onEnregistre={() => {}}
      />,
    );
    const id = /<span id="([^"]+)" class="fsv-fiche__raison">Enregistrement impossible/.exec(h)?.[1];
    expect(id).toBeTruthy();
    expect(h).toMatch(
      new RegExp(`<button[^>]*disabled[^>]*aria-describedby="${id}"|<button[^>]*aria-describedby="${id}"[^>]*disabled`),
    );
  });
});

describe('saisie de la fiche (F8, F10, F11, F12, F27)', () => {
  it('SSO, MFA et HDS : envoyés seulement s’ils changent ; une modification compte', () => {
    const f = fournisseur();
    const s = saisieDe(f);
    expect(corpsFiche(s, f)).not.toHaveProperty('mfa');
    expect(corpsFiche({ ...s, mfa: 'Oui', hds: 'Oui', sso: 'Non' }, f)).toMatchObject({
      mfa: 'Oui',
      hds: 'Oui',
      sso: 'Non',
    });
    expect(ficheModifiee(f, { ...s, mfa: 'Oui' })).toBe(true);
    expect(ficheModifiee(f, { ...s, mfa: 'Non' })).toBe(false);
  });
  it('contrôles types : seuls les absents (même intitulé ou même référence, sans accents ni casse) sont proposés', () => {
    const types = [
      { t: 'Vérifier l’intégration au SSO', ref: 'INDOBJ3.3', freq: 12 },
      { t: 'Revue des comptes', ref: 'A.5.18', freq: 12 },
      { t: 'Revue du service', ref: '', freq: 12 },
    ];
    expect(controlesTypesManquants([], types)).toHaveLength(3);
    expect(
      controlesTypesManquants(
        [
          { t: 'verifier l’integration  au sso', ref: '' },
          { t: 'Contrôle renommé', ref: 'a.5.18' },
        ],
        types,
      ).map((c) => c.t),
    ).toEqual(['Revue du service']);
    expect(controlesTypesManquants(types, types)).toEqual([]);
    const src = lire('Fournisseurs.tsx');
    expect(src).toContain('Les contrôles types sont déjà tous dans la fiche : rien à ajouter.');
  });
  it('bandeau MFA (Verre) : service SaaS seulement, ni « Oui » ni « N/A » ; autres styles inchangés', () => {
    const src = lire('Fournisseurs.tsx');
    expect(src).toContain(
      "const mfaAlerte = verre ? saas && mfa !== 'Oui' && mfa !== 'N/A' : fournisseur.mfa !== 'Oui';",
    );
  });
  it('contact : rappel du contact principal et lien vers l’onglet ; champ du registre gardé et envoyé tel quel', () => {
    const f = fournisseur();
    expect(corpsFiche(saisieDe(f), f)).toMatchObject({ contact: 'contact@exemple.invalid' });
    const src = lire('FicheFournisseurVerre.tsx');
    expect(src).toContain("onClick={() => aller('contacts')}");
    expect(src).toContain('Registre : {contactRegistre}');
  });
  it('erreur du serveur : le nom la porte (nom pris, nom refusé), sinon en tête de la fiche', () => {
    expect(champErreurFiche(new ApiError(409, 'Un fournisseur porte déjà ce nom.', null))).toBe('nom');
    expect(
      champErreurFiche(new ApiError(422, 'Données invalides — name : valeur trop courte ou trop petite', null)),
    ).toBe('nom');
    expect(champErreurFiche(new ApiError(422, 'Données invalides — certs : format invalide', null))).toBeNull();
    expect(champErreurFiche(new ApiError(412, 'Conflit', null))).toBeNull();
    expect(champErreurFiche(new Error('Réseau'))).toBeNull();
  });
  it('dates au format français (F18)', () => {
    expect(dateFr('2026-10-03')).toBe('03/10/2026');
    expect(dateFr('')).toBe('');
    expect(dateFr(null)).toBe('');
    expect(lire('Fournisseurs.tsx')).toContain('Évaluation du {jour(e.evaluatedAt)} · {e.evaluator}');
  });
  it('aides courtes des termes (F24) : bastion, HDS, SaaS, critique, MFA, SSO, RACI', () => {
    for (const cle of ['bastion', 'hds', 'saas', 'critique', 'mfa', 'sso', 'raci'] as const)
      expect(AIDES_FICHE_FOURNISSEUR[cle].length).toBeGreaterThan(20);
    expect(lire('MatriceRaci.tsx')).toContain('{AIDES_FICHE_FOURNISSEUR.raci}');
  });
});

describe('accessibilité de la fenêtre (A1 à A6) et autres défauts', () => {
  it('titre : le nom seul dans le titre, le logo à côté ; en-tête sans repère « banner », corps hors tabulation', () => {
    const h = html(<TitreFicheVerre nom="Éditeur fictif" id="SUP-001" titre={(c) => <h2 id="titre-fictif">{c}</h2>} />);
    const titre = /<h2 id="titre-fictif">([\s\S]*?)<\/h2>/.exec(h)?.[1] ?? '';
    expect(titre).toContain('Fiche de ');
    expect(titre).toContain('Éditeur fictif');
    expect(titre).not.toContain('<button');
    const src = lire('FicheFournisseurVerre.tsx');
    expect(src).toContain("const entete = { component: 'div' };");
    expect(src).toContain('lockScroll={false}');
    expect(src).toContain('<Modal.CloseButton aria-label="Fermer la fenêtre" icon={<IconeFermer />} />');
    // La fenêtre composée n'hérite pas du tabIndex 0 posé par le thème sur le corps des fenêtres.
    expect(src).not.toMatch(/body: \{ tabIndex/);
  });
  it('« Détacher » un critère demande confirmation (F15) ; « Évaluer le fournisseur » rouvre la fiche (F14)', () => {
    const src = lire('Fournisseurs.tsx');
    expect(src).toContain('onClick={() => (verre ? setADetacher(k) : changer(k.id, false))}');
    expect(src).toContain('title="Détacher le critère ?"');
    expect(src).toContain(
      "ouvrirFiche(qc.getQueryData<Fournisseur[]>(['suppliers'])?.find((x) => x.id === f.id) ?? f, 'evaluations');",
    );
  });
  it('retrait du certificat : vrai bouton avec corbeille (F9) ; contrôles en lignes qui se déplient (F7)', () => {
    const src = lire('Fournisseurs.tsx');
    expect(src).toMatch(
      /className="fsv-retirer"\s+leftSection=\{<IconeCorbeille \/>\}[\s\S]{0,120}Retirer le certificat/,
    );
    expect(src).toContain('<ul className="fsv-fiche-controles">');
    expect(src).toContain('aria-expanded={ouvert}');
  });
  it('un seul jeu d’icônes (F20) : plus de caractères ✎, ✕ ou + dans les boutons de la fiche', () => {
    for (const f of ['ContactsFournisseur.tsx', 'LogoFournisseur.tsx'])
      expect(lire(f)).not.toMatch(/<span aria-hidden="true">[✎✕+]<\/span>/);
    expect(lire('LogoFournisseur.tsx')).toContain('<IconeCorbeille />');
  });
  it('formulaire de contact dans l’ordre type, nom, prénom, fonction, e-mail, téléphone (F22)', () => {
    const src = lire('ContactsFournisseur.tsx');
    const ordre = [
      'label="Type"',
      'label="Nom"',
      'label="Prénom"',
      'label="Fonction"',
      'label="E-mail"',
      'label="Téléphone"',
    ].map((x) => src.indexOf(x));
    expect(ordre.every((x) => x > 0)).toBe(true);
    expect([...ordre].sort((a, b) => a - b)).toEqual(ordre);
  });
  it('CSS (Verre) : focus cyan des cases, cases et corbeille de 24 px, en-tête fixe, pied et onglets du téléphone', () => {
    expect(css).toContain(
      "html[data-style='verre'] :is(.mantine-Checkbox-input, .mantine-Radio-radio, .mantine-Switch-input, .mantine-Anchor-root):focus-visible { outline: var(--suivi-trait-l) solid var(--verre-focus);",
    );
    expect(css).toContain(
      "html[data-style='verre'] .fsv-fiche-fenetre .mantine-Checkbox-root { --checkbox-size: var(--verre-cible-min); }",
    );
    expect(css).toMatch(/\.fsv-logo-retirer:not\(#_\) \{[^}]*inline-size: var\(--verre-cible-min\);/);
    expect(css).toMatch(/> \.mantine-Modal-header:not\(#_\) \{[^}]*block-size: var\(--fsv-entete-h\);/);
    expect(css).toMatch(/@media \(max-width: 36em\) \{[^@]*\.fsv-fiche \.mantine-Tabs-list \{ flex-wrap: wrap;/);
    expect(css).toMatch(/\.mantine-Group-root\.confirmation-actions:not\(#_\) \{[^}]*background: none;/);
  });
});
