/* États de lecture des écrans, tous styles (décision du RSSI du 06/12/2026, constats F2, F30 et F31 de la critique) :
   - pendant la lecture : un indicateur (rôle « status »), ni compteur à zéro, ni « Aucun élément », ni tableau vide ;
   - après un échec : une seule alerte par écran, formulée pour la personne, le détail technique en second et un bouton
     « Réessayer » ; ni zéro ni « Aucun élément » ;
   - données lues : l'affichage ne change pas, un vrai zéro lu reste affiché.
   Rendu statique, données fictives, sans réseau (cache prérempli ; une requête en erreur y reste en erreur). */
import { MantineProvider } from '@mantine/core';
import { businessDefaults, type MeOut } from '@suivi/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../src/api';
import { Pronostic } from '../src/audit/Pronostic';
import { AlerteLecture, AlerteLectureVue, type Lecture } from '../src/components/lecture';
import { DeclarationApplicabilite } from '../src/dda/Dda';
import { RegistreIncidents } from '../src/incidents/Incidents';
import { DocumentsPage } from '../src/pages/Documents';
import { PilotagePage } from '../src/pages/Pilotage';
import { Bibliotheque } from '../src/pilotage/Bibliotheque';
import { BibliothequeStudio } from '../src/pilotage/BibliothequeStudio';
import { BusinessRegistry } from '../src/pilotage/Registry';
import { ME_KEY, SessionProvider } from '../src/session';
import { VeilleReglementairePage } from '../src/veille-reglementaire/VeilleReglementaire';

const SMSI = '00000000-0000-4000-8000-0000000000dd';
const PANNE = new ApiError(500, 'Erreur interne du serveur.', null);
const decode = (h: string) =>
  h
    .replace(/&#x27;/g, '’')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&');
const compter = (h: string, motif: RegExp) => (h.match(motif) ?? []).length;
const alertes = (h: string) => compter(h, /role="alert"/g);
const reessayer = (h: string) => compter(h, />Réessayer</g);

type Cache = { cle: readonly unknown[]; etat: 'erreur' | unknown }[];

function client(permissions: string[], cache: Cache) {
  // retryOnMount coupé : une requête déjà en erreur dans le cache reste en erreur au rendu (sinon elle repart en chargement).
  const qc = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false, retryOnMount: false } },
  });
  qc.setQueryData(ME_KEY, {
    stage: 'ok',
    permissions,
    preferences: null,
    appearance: { theme: 'sombre', densite: 'normale', style: 'verre', fenetres: 'sobres' },
  } as unknown as MeOut);
  for (const { cle, etat } of cache) {
    if (etat === 'erreur')
      qc.getQueryCache().build(qc, { queryKey: cle }).setState({ status: 'error', error: PANNE, fetchStatus: 'idle' });
    else qc.setQueryData(cle, etat);
  }
  return qc;
}

function rendre(element: ReactElement, { permissions = [] as string[], cache = [] as Cache, url = '/' } = {}) {
  return decode(
    renderToStaticMarkup(
      createElement(
        QueryClientProvider,
        { client: client(permissions, cache) },
        createElement(
          MantineProvider,
          null,
          createElement(
            MemoryRouter,
            { initialEntries: [url] },
            createElement(SessionProvider, { fallback: 'Session absente', children: element }),
          ),
        ),
      ),
    ),
  );
}

const pageVide = { pages: [{ items: [], total: 0, nextOffset: null }], pageParams: [0] };
const CLE_CONSTATS = ['grc', SMSI, 'business-register', 'nonconformity', ''];
const registre = (props: Partial<Parameters<typeof BusinessRegistry>[0]> = {}) =>
  createElement(BusinessRegistry, {
    smsi: SMSI,
    kind: 'nonconformity',
    onOpen: () => undefined,
    onCreate: () => undefined,
    onDecision: () => undefined,
    ...props,
  });
const DROITS_CONSTATS = ['ecarts:lire', 'ecarts:modifier', 'pilotage:lire'];

describe('alerte de lecture commune', () => {
  const lecture = (p: Partial<Lecture> = {}): Lecture => ({
    message: 'Les fiches fictives n’ont pas pu être lues.',
    error: null,
    relire: vi.fn(),
    ...p,
  });
  it('ne dit rien tant qu’aucune lecture n’échoue', () => {
    expect(AlerteLecture({ lectures: [lecture(), lecture({ message: 'Autre lecture fictive.' })] })).toBeNull();
  });
  it('réunit les échecs en une alerte : message de la première lecture en titre, détail technique dédoublonné', () => {
    const a = lecture({ error: PANNE }),
      b = lecture({ message: 'Les indicateurs fictifs n’ont pas pu être lus.', error: PANNE, enCours: true }),
      c = lecture({ message: 'Lecture réussie fictive.' });
    const vue = AlerteLecture({ lectures: [a, b, c] })!;
    expect(vue.type).toBe(AlerteLectureVue);
    expect(vue.props).toMatchObject({
      titre: 'Les fiches fictives n’ont pas pu être lues.',
      autres: ['Les indicateurs fictifs n’ont pas pu être lus.'],
      detail: 'Erreur interne du serveur.',
      enCours: true,
    });
    // « Réessayer » relance les seules lectures en échec.
    vue.props.onReessayer();
    expect(a.relire).toHaveBeenCalledOnce();
    expect(b.relire).toHaveBeenCalledOnce();
    expect(c.relire).not.toHaveBeenCalled();
  });
  it('affiche le message pour la personne, puis le détail technique et « Réessayer »', () => {
    const h = rendre(
      createElement(AlerteLectureVue, {
        titre: 'Les constats n’ont pas pu être lus.',
        detail: 'Erreur interne du serveur.',
        onReessayer: () => undefined,
      }),
    );
    expect(alertes(h)).toBe(1);
    expect(h.indexOf('Les constats n’ont pas pu être lus.')).toBeLessThan(h.indexOf('Détail technique'));
    expect(h).toContain('Détail technique : Erreur interne du serveur.');
    expect(reessayer(h)).toBe(1);
  });
});

describe('registre du Pilotage (Amélioration continue, Plan de contrôle, Exercices…)', () => {
  it('chargement : un indicateur, ni « 0 constats », ni invitation, ni tableau vide', () => {
    const h = rendre(registre(), { permissions: DROITS_CONSTATS });
    expect(h).toContain('role="status"');
    expect(h).toContain('Chargement des constats…');
    expect(h).not.toMatch(/\d+ constats?\b/);
    expect(h).not.toContain('Aucune fiche pour le moment');
    expect(h).not.toContain('Fiches du registre');
    expect(alertes(h)).toBe(0);
  });
  it('erreur : une seule alerte formulée pour la personne, avec « Réessayer », ni zéro ni invitation', () => {
    const h = rendre(registre(), { permissions: DROITS_CONSTATS, cache: [{ cle: CLE_CONSTATS, etat: 'erreur' }] });
    expect(alertes(h)).toBe(1);
    expect(h).toContain('Les constats n’ont pas pu être lus.');
    expect(h).toContain('Détail technique : Erreur interne du serveur.');
    expect(reessayer(h)).toBe(1);
    expect(h).not.toMatch(/\d+ constats?\b/);
    expect(h).not.toContain('Aucune fiche pour le moment');
    expect(h).not.toContain('Chargement des constats');
  });
  it('erreur des lectures annexes de l’écran : elles rejoignent la même alerte', () => {
    const indicateurs: Lecture = {
      message: 'Les indicateurs d’amélioration n’ont pas pu être lus.',
      error: PANNE,
      relire: () => undefined,
    };
    const h = rendre(registre({ lecturesAnnexes: [indicateurs] }), {
      permissions: DROITS_CONSTATS,
      cache: [{ cle: CLE_CONSTATS, etat: 'erreur' }],
    });
    expect(alertes(h)).toBe(1);
    expect(reessayer(h)).toBe(1);
    expect(h.indexOf('Les constats n’ont pas pu être lus.')).toBeLessThan(
      h.indexOf('Les indicateurs d’amélioration n’ont pas pu être lus.'),
    );
  });
  it('fiches lues sans aucune fiche : le vrai zéro et l’invitation restent, sans indicateur ni alerte', () => {
    const h = rendre(registre(), { permissions: DROITS_CONSTATS, cache: [{ cle: CLE_CONSTATS, etat: pageVide }] });
    expect(h).toContain('>0 constat<');
    expect(h).toContain('Aucune fiche pour le moment');
    // Critique Verre, constat F62 (11/12/2026) : sans fiche, plus d'en-tête de tableau vide sous le message.
    expect(h).not.toContain('Fiches du registre');
    expect(h).not.toContain('role="status"');
    expect(alertes(h)).toBe(0);
  });
  it('autre registre lu à zéro : « 0 fiches » inchangé', () => {
    const h = rendre(registre({ kind: 'control' }), {
      permissions: ['pilotage:lire'],
      cache: [{ cle: ['grc', SMSI, 'business-register', 'control', ''], etat: pageVide }],
    });
    expect(h).toContain('>0 fiche<');
  });
});

describe('une seule alerte par écran du Pilotage', () => {
  const pilotage = (section: string, permissions: string[], cache: Cache) =>
    rendre(
      createElement(Routes, null, createElement(Route, { path: '/pilotage/:section', element: <PilotagePage /> })),
      {
        url: `/pilotage/${section}`,
        permissions,
        cache: [
          { cle: ['grc', 'smsis'], etat: [{ id: SMSI, name: 'Périmètre fictif' }] },
          { cle: ['grc', SMSI, 'policy'], etat: { definition: businessDefaults() } },
          ...cache,
        ],
      },
    );
  it('Amélioration continue : indicateurs et constats en échec, une alerte', () => {
    const h = pilotage('amelioration', DROITS_CONSTATS, [
      { cle: ['grc', SMSI, 'improvement-indicators'], etat: 'erreur' },
      { cle: CLE_CONSTATS, etat: 'erreur' },
    ]);
    expect(alertes(h)).toBe(1);
    expect(reessayer(h)).toBe(1);
    expect(h).toContain('Les constats n’ont pas pu être lus.');
    expect(h).toContain('Les indicateurs d’amélioration n’ont pas pu être lus.');
    expect(h).not.toMatch(/\d+ constats?\b/);
  });
  it('Amélioration continue : seuls les indicateurs en échec, l’alerte les nomme', () => {
    const h = pilotage('amelioration', DROITS_CONSTATS, [
      { cle: ['grc', SMSI, 'improvement-indicators'], etat: 'erreur' },
      { cle: CLE_CONSTATS, etat: pageVide },
    ]);
    expect(alertes(h)).toBe(1);
    expect(h).toContain('Les indicateurs d’amélioration n’ont pas pu être lus.');
    expect(h).toContain('>0 constat<');
  });
  it('Exercices et RETEX : plan d’exercices et fiches en échec, une alerte', () => {
    const h = pilotage(
      'exercices',
      ['pilotage:lire'],
      [
        { cle: ['plans', SMSI], etat: 'erreur' },
        { cle: ['grc', SMSI, 'business-register', 'continuity_exercise', ''], etat: 'erreur' },
      ],
    );
    expect(alertes(h)).toBe(1);
    expect(reessayer(h)).toBe(1);
    expect(h).toContain('Les fiches du registre n’ont pas pu être lues.');
    expect(h).toContain('Le plan d’exercices n’a pas pu être lu.');
    expect(h).not.toMatch(/\d+ fiches?\b/);
  });
  it('Plan de contrôle en chargement : l’indicateur, sans « 0 fiches »', () => {
    const h = pilotage('controles', ['pilotage:lire'], []);
    expect(h).toContain('Chargement des fiches…');
    expect(h).not.toMatch(/\d+ fiches?\b/);
  });
});

describe('registre des incidents : « Aucun élément » seulement une fois lu', () => {
  const CLE = ['incidents', SMSI];
  const incidents = (cache: Cache) =>
    rendre(createElement(RegistreIncidents, { smsi: SMSI }), { permissions: ['incidents:lire'], cache });
  it('chargement : l’indicateur, pas de ligne vide', () => {
    const h = incidents([]);
    expect(h).toContain('Chargement des incidents…');
    expect(h).not.toContain('Aucun élément.');
  });
  it('erreur : pas de ligne vide ni d’indicateur', () => {
    const h = incidents([{ cle: CLE, etat: 'erreur' }]);
    expect(h).not.toContain('Aucun élément.');
    expect(h).not.toContain('Chargement des incidents');
  });
  it('registre lu et vide : « Aucun élément. »', () => {
    const h = incidents([{ cle: CLE, etat: { version: 1, incidents: [], categorieEntite: '', ecarts: {} } }]);
    expect(h).toContain('Aucun élément.');
    expect(h).not.toContain('Chargement des incidents');
  });
});

describe('Bibliothèque de référentiels', () => {
  const CLE_CATALOGUE = ['library', 'frameworks'];
  const bibliotheque = (cache: Cache, permissions = ['conformite:lire', 'audit:lire']) =>
    rendre(createElement(Bibliotheque, { smsi: SMSI }), { permissions, cache });
  it('erreur : une alerte, plus de « Chargement… » ni de second message dans la liste', () => {
    const h = bibliotheque([
      { cle: CLE_CATALOGUE, etat: 'erreur' },
      { cle: ['grc', SMSI, 'couverture', null], etat: 'erreur' },
      { cle: ['library', 'ia-kit'], etat: 'erreur' },
    ]);
    expect(alertes(h)).toBe(1);
    expect(h).toContain('Le kit d’intégration IA n’a pas pu être lu.');
    expect(h).not.toContain('Aucun kit importé');
    expect(reessayer(h)).toBe(1);
    expect(h).toContain('La bibliothèque de référentiels n’a pas pu être lue.');
    expect(h).not.toContain('Chargement…');
    expect(h).not.toContain('n’a pas pu être chargée');
    expect(h).not.toContain('Chargement non confirmé');
  });
  it('chargement : « Chargement… » et l’indicateur de la liste, sans alerte', () => {
    const h = bibliotheque([]);
    expect(h).toContain('Chargement…');
    expect(h).toContain('Chargement de la bibliothèque…');
    expect(alertes(h)).toBe(0);
  });
  it('catalogue lu et vide : le vrai zéro', () => {
    const h = bibliotheque([
      { cle: CLE_CATALOGUE, etat: [] },
      { cle: ['grc', SMSI, 'couverture', null], etat: { frameworks: [] } },
    ]);
    // critique Verre, constat F36 (11/12/2026) : pluriel accordé ; avant : « 0 référentiel(s) ».
    expect(h).toContain('0 référentiel dans la bibliothèque');
    expect(h).toContain('Aucun référentiel dans la bibliothèque.');
  });
});

describe('DdA, Carte du prochain audit, Veille réglementaire, Documents', () => {
  it('DdA : indicateur pendant la lecture, alerte avec « Réessayer » après un échec', () => {
    const dda = (cache: Cache) =>
      rendre(createElement(DeclarationApplicabilite, { reference: 'A', smsi: SMSI }), {
        permissions: ['audit:lire'],
        cache,
      });
    const chargement = dda([]);
    expect(chargement).toContain('Chargement de la déclaration d’applicabilité…');
    expect(alertes(chargement)).toBe(0);
    const erreur = dda([{ cle: ['dda-A', SMSI], etat: 'erreur' }]);
    expect(alertes(erreur)).toBe(1);
    expect(reessayer(erreur)).toBe(1);
    expect(erreur).toContain('La déclaration d’applicabilité n’a pas pu être lue.');
    expect(erreur).not.toContain('Chargement de la déclaration');
  });
  it('Carte du prochain audit : indicateur, puis alerte avec « Réessayer »', () => {
    const chargement = rendre(createElement(Pronostic), { permissions: ['audit:lire'] });
    expect(chargement).toContain('Chargement de la carte du prochain audit…');
    const erreur = rendre(createElement(Pronostic), {
      permissions: ['audit:lire'],
      cache: [{ cle: ['audit-suivi'], etat: 'erreur' }],
    });
    expect(alertes(erreur)).toBe(1);
    expect(reessayer(erreur)).toBe(1);
    expect(erreur).toContain('La carte du prochain audit n’a pas pu être lue.');
  });
  it('Veille réglementaire : trois lectures en échec, une seule alerte ; indicateur pendant la lecture', () => {
    const droits = ['veille_reglementaire:lire'];
    const chargement = rendre(createElement(VeilleReglementairePage), { permissions: droits });
    expect(chargement).toContain('Chargement des publications…');
    expect(alertes(chargement)).toBe(0);
    const PUBLICATIONS = [
      'veille-reglementaire',
      'publications',
      { statut: '', domaine: '', source: '', q: '' },
      1,
    ] as const;
    const erreur = rendre(createElement(VeilleReglementairePage), {
      permissions: droits,
      cache: [
        { cle: ['veille-reglementaire', 'synthese'], etat: 'erreur' },
        { cle: PUBLICATIONS, etat: 'erreur' },
        { cle: ['veille-reglementaire', 'sources'], etat: 'erreur' },
      ],
    });
    expect(alertes(erreur)).toBe(1);
    expect(reessayer(erreur)).toBe(1);
    expect(erreur).toContain('Les publications de la veille réglementaire n’ont pas pu être lues.');
    expect(erreur).toContain('L’état des sources n’a pas pu être lu.');
    expect(compter(erreur, /Erreur interne du serveur\./g)).toBe(1);
  });
  it('Documents : indicateur pendant la lecture, alerte formulée pour la personne après un échec', () => {
    const page = (cache: Cache) =>
      rendre(createElement(DocumentsPage), { permissions: ['documents:lire'], cache, url: '/documents' });
    const chargement = page([]);
    expect(chargement).toContain('Chargement des documents…');
    expect(chargement).not.toContain('Aucun document.');
    const CLE = ['documents', new URLSearchParams({ tri: 'modifie', ordre: 'desc', trash: '0' }).toString()];
    const erreur = page([{ cle: CLE, etat: 'erreur' }]);
    expect(erreur).toContain('Les documents n’ont pas pu être lus.');
    expect(erreur).not.toContain('Chargement des documents');
    expect(erreur).not.toContain('Aucun document.');
  });
});

describe('phrases de passage entre les deux échelles (F14)', () => {
  it('Bibliothèque : évaluation de l’exigence, renvoi à la mise en œuvre déclarée de la DdA, avec lien', () => {
    const h = bibliothequeLue(['conformite:lire', 'audit:lire']);
    expect(h).toContain('Évaluation de l’exigence');
    expect(h).toContain('validation métier');
    expect(h).toContain('La mise en œuvre déclarée mesure par mesure (Total, Partiel, Insuffisant)');
    expect(h).toMatch(/<a[^>]*href="\/pilotage\/dda-iso"[^>]*>déclaration d’applicabilité \(DdA\)<\/a>/);
  });
  it('Bibliothèque sans droit de lire la DdA : la phrase, sans lien', () => {
    const h = bibliothequeLue(['conformite:lire']);
    expect(h).toContain('déclaration d’applicabilité (DdA)');
    expect(h).not.toContain('href="/pilotage/dda-iso"');
  });
  it('DdA : mise en œuvre déclarée, renvoi à l’évaluation des exigences de la Bibliothèque, avec lien', () => {
    const dda = (permissions: string[]) =>
      rendre(createElement(DeclarationApplicabilite, { reference: 'ISO', smsi: SMSI }), {
        permissions,
        cache: [{ cle: ['dda-ISO', SMSI], etat: { version: 1, reference: 'ISO', mesures: [], dda: {}, ecarts: [] } }],
      });
    const h = dda(['audit:lire', 'conformite:lire']);
    expect(h).toContain('Mise en œuvre déclarée : le niveau (Total, Partiel, Insuffisant) déclaré pour chaque mesure');
    expect(h).toContain('de «\u00a0Non implémenté\u00a0» à «\u00a0Validé métier\u00a0»');
    expect(h).toMatch(/<a[^>]*href="\/pilotage\/bibliotheque"[^>]*>Bibliothèque de référentiels<\/a>/);
    expect(dda(['audit:lire'])).not.toContain('href="/pilotage/bibliotheque"');
  });
  it('le studio seul (sans phrase fournie) reste inchangé', () => {
    const h = renderToStaticMarkup(
      createElement(
        MantineProvider,
        null,
        createElement(BibliothequeStudio, {
          catalogue: [],
          chargement: false,
          smsi: SMSI,
          couverture: [],
          couvertureChargement: false,
          couvertureErreur: false,
          modifier: false,
          onImporter: () => undefined,
          onExigences: () => undefined,
          onEdition: () => undefined,
          onCouverture: () => undefined,
          outils: null,
        }),
      ),
    );
    expect(h).not.toContain('passage-echelles');
  });
});

function bibliothequeLue(permissions: string[]) {
  return rendre(createElement(Bibliotheque, { smsi: SMSI }), {
    permissions,
    cache: [
      { cle: ['library', 'frameworks'], etat: [] },
      { cle: ['grc', SMSI, 'couverture', null], etat: { frameworks: [] } },
    ],
  });
}
