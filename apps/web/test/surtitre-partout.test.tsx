/* Surtitre partout (décision du RSSI du 08/12/2026) : toutes les pages ont le même en-tête, surtitre de famille, titre
   principal (un seul h1, dans l'en-tête commun), puis contexte, aide et action à droite. Table des familles d'en-tête des
   pages hors menu (le menu ne change pas), règles du surtitre qui couvrent ces pages, et rendu des pages corrigées : un
   seul h1, dans un `.page-header` enfant direct de `.page`. Personne et données fictives, rendu statique sans réseau. */
import { MantineProvider } from '@mantine/core';
import { DEFAULT_PREFERENCES, type MeOut } from '@suivi/shared';
import { contrast, Page } from '@suivi/ui';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { readFileSync } from 'node:fs';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  COMPTE_ET_ADMINISTRATION,
  ESPACE_DE_TRAVAIL,
  FAMILLES,
  FAMILLES_HORS_MENU,
  familleEntete,
  famillesVisibles,
  localiser,
} from '../src/navigation';

const { etat } = vi.hoisted(() => ({ etat: { verre: false } }));
const ME = {
  stage: 'ok',
  user: { id: 'u-fictif', username: 'personne.fictive', displayName: 'Personne Fictive', sso: false },
  permissions: [],
  preferences: undefined,
  passwordMinLength: 12,
  appearance: { style: 'standard', theme: 'clair', densite: 'confort' },
  orgName: 'Organisation fictive',
  version: 'test',
} as unknown as MeOut;
vi.mock('../src/session', async (original) => ({
  ...(await original<Record<string, unknown>>()),
  useMe: () => ({ ...ME, appearance: { ...ME.appearance, style: etat.verre ? 'verre' : 'standard' } }),
  useCan: () => () => true,
  usePermission: () => () => true,
  useStyleVerre: () => etat.verre,
  usePreferences: () => ({ prefs: DEFAULT_PREFERENCES, save: async () => undefined }),
}));
beforeEach(() => {
  etat.verre = false;
});

const source = (f: string) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const feuille = (f: string) =>
  readFileSync(new URL(`../../../packages/ui/src/${f}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const PORTEE = "html[data-style='verre'][data-mantine-color-scheme]";

/* ------------------------------------------------------------------ Arbre du rendu statique */
interface Noeud {
  balise: string;
  classes: string[];
  enfants: Noeud[];
  parent: Noeud | null;
}
/** Arbre des éléments d'un rendu de react-dom/server (balises fermées ou auto-fermantes, attributs entre guillemets). */
function arbre(html: string): Noeud {
  const racine: Noeud = { balise: '#racine', classes: [], enfants: [], parent: null };
  const VIDES = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'wbr']);
  let courant = racine;
  for (const m of html.matchAll(/<(\/?)([a-zA-Z][\w-]*)((?:\s+[^\s=/>]+(?:="[^"]*")?)*)\s*(\/?)>/g)) {
    const [, fin, balise, attributs, auto] = m;
    const nom = balise!.toLowerCase();
    if (fin) {
      while (courant.parent && courant.balise !== nom) courant = courant.parent;
      if (courant.parent) courant = courant.parent;
      continue;
    }
    const classes =
      /\sclass="([^"]*)"/
        .exec(attributs ?? '')?.[1]
        ?.split(/\s+/)
        .filter(Boolean) ?? [];
    const n: Noeud = { balise: nom, classes, enfants: [], parent: courant };
    courant.enfants.push(n);
    if (!auto && !VIDES.has(nom)) courant = n;
  }
  return racine;
}
const tous = (n: Noeud): Noeud[] => [n, ...n.enfants.flatMap(tous)];

/** Un seul h1, dans l'en-tête commun (`header.page-header > .page-header__titre`), lui-même enfant direct de la page
    (`.page`), elle-même premier élément du rendu (enfant direct de la zone principale). */
function enTeteCommun(html: string) {
  const r = arbre(html);
  const h1 = tous(r).filter((n) => n.balise === 'h1');
  expect(h1, 'nombre de h1').toHaveLength(1);
  const titre = h1[0]!.parent!;
  expect(titre.classes).toContain('page-header__titre');
  const entete = titre.parent!;
  expect(entete.balise).toBe('header');
  expect(entete.classes).toContain('page-header');
  const page = entete.parent!;
  expect(page.classes).toContain('page');
  expect(page.parent, 'la page est le premier niveau du rendu').toBe(r);
  return { page, entete };
}

let cache = new QueryClient();
beforeEach(() => {
  cache = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });
});
const rendre = (n: ReactNode, adresse = '/', motif = '*') =>
  renderToStaticMarkup(
    createElement(
      QueryClientProvider,
      { client: cache },
      createElement(
        MantineProvider,
        null,
        createElement(
          MemoryRouter,
          { initialEntries: [adresse] },
          createElement(Routes, null, createElement(Route, { path: motif, element: n })),
        ),
      ),
    ),
  );

/* ------------------------------------------------------------------ Familles d'en-tête */
describe('familles d’en-tête des pages hors menu', () => {
  const ATTENDU: [string, string][] = [
    ['/', 'Espace de travail'],
    ['/assistant', 'Espace de travail'],
    ['/assistant/conversation-fictive', 'Espace de travail'],
    ['/retex', 'Résilience'],
    ['/retex/INC-FICTIF-1', 'Résilience'],
    ['/account', 'Compte et administration'],
    ['/admin', 'Compte et administration'],
    ['/admin/users', 'Compte et administration'],
    ['/parametres', 'Compte et administration'],
    ['/parametres/apparence', 'Compte et administration'],
    ['/parametres/configuration-grc', 'Compte et administration'],
    ['/parametres/configuration-grc/risk', 'Compte et administration'],
    ['/plateforme', 'Compte et administration'],
    ['/plateforme/apparence', 'Compte et administration'],
    ['/systeme', 'Compte et administration'],
    ['/systeme/flux-externes', 'Compte et administration'],
    ['/aide', 'Compte et administration'],
    ['/installation/flux-externes', 'Compte et administration'],
    ['/pilotage/rappels', 'Compte et administration'],
    ['/pilotage/configuration', 'Compte et administration'],
  ];
  it('le bon surtitre pour chaque route hors menu', () => {
    for (const [adresse, libelle] of ATTENDU) expect(familleEntete(adresse)?.label, adresse).toBe(libelle);
    expect(familleEntete('/retex')?.id).toBe('resilience');
    expect(familleEntete('/')?.id).toBe('espace');
    expect(familleEntete('/account')?.id).toBe('compte');
    expect(ESPACE_DE_TRAVAIL.label).toBe('Espace de travail');
    expect(COMPTE_ET_ADMINISTRATION.label).toBe('Compte et administration');
  });

  it('les pages du menu gardent leur famille ; une adresse inconnue ou voisine n’a pas de surtitre', () => {
    expect(familleEntete('/cartographie/risques')).toEqual({ id: 'organisation', label: 'Organisation' });
    expect(familleEntete('/vulnerabilites/rapport')).toEqual({ id: 'risques', label: 'Risques' });
    expect(familleEntete('/veille-reglementaire')?.label).toBe('Conformité et audits');
    expect(familleEntete('/documents/abc')?.id).toBe('documents');
    expect(familleEntete('/pilotage')?.id).toBe('pilotage');
    for (const ailleurs of ['/inconnue', '/administration', '/retexx', '/aide-memoire', '/accounts', '/assistants'])
      expect(familleEntete(ailleurs), ailleurs).toBeUndefined();
  });

  it('le menu ne change pas : aucune page hors menu n’est localisée dans une famille ni proposée au menu', () => {
    const adresses = famillesVisibles(() => true).flatMap((f) => f.destinations.flatMap((d) => d.rubriques));
    for (const [adresse] of FAMILLES_HORS_MENU) {
      expect(localiser(adresse), adresse).toBeUndefined();
      expect(adresses.some((r) => r.to === adresse)).toBe(false);
    }
    expect(FAMILLES.map((f) => f.id)).not.toContain('espace');
    expect(FAMILLES.map((f) => f.id)).not.toContain('compte');
  });

  it('chaque page de la coquille (hors redirections) a un surtitre', () => {
    const main = source('main.tsx');
    const coquille = main.slice(main.indexOf('element: <RequireAuth />'), main.indexOf("path: '*'"));
    const toutes = [...coquille.matchAll(/\{ path: '([^']+)', element: <(\w+)/g)];
    const redirections = toutes.filter(([, , element]) => /^(Navigate|Redirection)/.test(element!)).map(([, c]) => c);
    const routes = toutes
      .filter(([, , element]) => !/^(Navigate|Redirection)/.test(element!))
      .map(([, chemin]) => chemin!.replace(/\/:\w+\?$/, '').replace(/:\w+/g, 'fictif') || '/');
    // Critique Verre, constat F86 (12/12/2026) : avant, /parametres/:section? et /admin/:tab? étaient des pages et le
    // seuil portait sur plus de 30 pages ; ce sont désormais des redirections vers les cartes (29 pages). Le relevé des
    // routes de la coquille garde son seuil de plus de 30, les deux anciennes adresses sont lues comme des redirections.
    expect(toutes.length).toBeGreaterThan(30);
    expect(redirections).toEqual(expect.arrayContaining(['/parametres/:section?', '/admin/:tab?']));
    expect(routes.length).toBeGreaterThan(28);
    for (const chemin of routes) expect(familleEntete(chemin), chemin).toBeDefined();
  });

  it('la coquille pose la famille d’en-tête sur la zone principale ; le menu suit toujours la famille du menu', () => {
    const layout = source('components/Layout.tsx');
    expect(layout).toContain('const surtitre = familleEntete(loc.pathname);');
    expect(layout).toContain('data-famille={surtitre?.id}');
    expect(layout).toContain('data-famille-libelle={surtitre?.label}');
    // Dépliage et surbrillance du menu : la famille du menu seulement (une page hors menu n'en déplie aucune).
    expect(layout).toContain('const familleDeLaPage = localiser(loc.pathname)?.famille.id;');
    expect(layout).toContain('const dansLaFamille = familleDeLaPage === famille.id;');
  });
});

/* ------------------------------------------------------------------ Règles du surtitre */
describe('règles du surtitre (style « Verre »)', () => {
  const typo = feuille('verre-typo.css');
  const plat = typo.replace(/\s+/g, ' ');
  const corps = (prelude: string) => {
    const i = plat.indexOf(`${prelude} {`);
    return i < 0 ? undefined : plat.slice(i + prelude.length + 2, plat.indexOf('}', i));
  };
  it('la règle générique vaut pour toute famille posée, hors menu comprises', () => {
    const avant = corps(`${PORTEE} .app-main[data-famille]:has(> .page > .page-header)::before`);
    expect(avant).toContain('content: attr(data-famille-libelle);');
    expect(corps(`${PORTEE} .app-main[data-famille] > .page:has(> .page-header)`)).toContain('display: contents;');
    expect(corps(`${PORTEE} .app-main[data-famille] > .page > .page-header`)).toContain('order: -20;');
  });

  it('une teinte pour chaque famille d’en-tête : celle de la famille, sinon la teinte secondaire neutre', () => {
    const familles = new Set(FAMILLES_HORS_MENU.map(([, f]) => f.id));
    expect([...familles].sort()).toEqual(['compte', 'espace', 'resilience']);
    expect(corps(`${PORTEE} .app-main:is([data-famille='espace'], [data-famille='compte'])::before`)).toContain(
      'color: var(--verre-secondaire-2);',
    );
    expect(corps(`${PORTEE} .app-main[data-famille='resilience']::before`)).toContain('color: var(--verre-rose);');
  });

  it('teinte secondaire à 4,5:1 au moins sur le fond de page, en clair et en sombre', () => {
    const verre = feuille('verre.css');
    const jeton = (prelude: string, nom: string) => {
      const i = verre.indexOf(`${prelude} {`);
      const bloc = verre.slice(i, verre.indexOf('}', i));
      return new RegExp(`--${nom}:\\s*(#[0-9a-f]{6});`).exec(bloc)?.[1] ?? '';
    };
    for (const portee of ["html[data-style='verre']", "html[data-style='verre'][data-mantine-color-scheme='light']"]) {
      const fond = jeton(portee, 'verre-fond-page');
      const teinte = jeton(portee, 'verre-secondaire-2');
      expect(fond, portee).toMatch(/^#/);
      expect(contrast(teinte, fond), `${portee} : ${teinte} sur ${fond}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('accueil : sourcil masqué sous le surtitre ; tableau de bord et carte au rythme serré ; carte plein écran gardée', () => {
    expect(corps(`${PORTEE} .app-main[data-famille]:has(> .page > .page-header) > .page > .page-eyebrow`)).toContain(
      'display: none;',
    );
    // Rythme serré : le tableau de bord de l'accueil et la cartographie seulement (la préparation de revue, .tdb elle aussi,
    // garde la colonne espacée de sa famille).
    const accueil = `${PORTEE} .app-main[data-famille='espace']:has(> .page > .page-header):has(.tdb)`;
    const carte = `${PORTEE} .app-main[data-famille]:has(> .page.carte-page > .page-header)`;
    expect(corps(`${accueil}, ${carte}`)).toContain('gap: var(--mantine-spacing-sm);');
    expect(corps(`${accueil}::before, ${carte}::before`)).toContain(
      'margin-bottom: calc(var(--mantine-spacing-sm) * -1 + 0.2rem);',
    );
    expect(plat).not.toMatch(/\.app-main\[data-famille\][^{]*:has\(\.tdb/);
    expect(corps(`${PORTEE} .app-main[data-famille] > .page.carte-plein-ecran:not(#_)`)).toContain('display: flex;');
  });

  it('rapport : ni en-tête d’écran ni surtitre à l’impression ; titre du document au dessin de l’ancien h1', () => {
    const tendances = feuille('neon-tendances.css');
    const impression = tendances.slice(tendances.indexOf('@media print')).replace(/\s+/g, ' ');
    expect(impression).toContain('.shell:has(.rapport-doc) .shell-main > .page > :not(.rapport-doc),');
    expect(impression).toContain('.shell:has(.rapport-doc) .shell-main::before { content: none !important; }');
    expect(tendances).toMatch(
      /\.rapport-doc \.rp-entete > h2 \{\s*margin: 0;\s*font-size: var\(--mantine-h2-font-size\);/,
    );
    expect(corps(`${PORTEE} .app-main .rapport-doc .rp-entete > h2:not(#_)`)).toContain(
      'font-size: var(--verre-titre-page);',
    );
  });
});

/* ------------------------------------------------------------------ Pages corrigées */
describe('pages corrigées : un seul h1, dans l’en-tête commun enfant direct de la page', () => {
  it('Rapport de pilotage des vulnérabilités (tous styles) : en-tête hors de la zone d’écran, avant elle', async () => {
    const { RapportPage } = await import('../src/vulnerabilites/Rapport');
    for (const verre of [false, true]) {
      etat.verre = verre;
      const { page, entete } = enTeteCommun(rendre(createElement(RapportPage)));
      expect(page.enfants[0]).toBe(entete);
      expect(page.enfants.some((n) => n.classes.includes('rapport-ecran'))).toBe(true);
      expect(tous(entete).some((n) => n.classes.includes('rapport-ecran'))).toBe(false);
    }
  });

  it('Rapport : le titre du document est un h2', async () => {
    const source_ = source('vulnerabilites/Rapport.tsx');
    expect(source_).toContain('<h2>Rapport de pilotage des vulnérabilités</h2>');
    expect(source_).not.toContain('<h1>');
  });

  it('Cartographie : la page porte la boîte de la carte (plein écran compris) et l’en-tête en est le premier enfant', () => {
    const carte = source('pages/Cartographie.tsx');
    expect(carte).toMatch(
      /<Page className=\{`carte-page\$\{full \? ' carte-plein-ecran' : ''\}`\}>\s*<PageHeader title=\{titre\} description=\{sousTitre\} actions=\{barreVue\} \/>/,
    );
    expect(carte).not.toContain('<div className={`carte-page');
    const app = readFileSync(new URL('../src/app.css', import.meta.url), 'utf8');
    expect(app).toMatch(/\.app-main \.page\.carte-page \{\s*gap: var\(--mantine-spacing-sm\);/);
  });

  it('Mes contributions RETEX : en-tête commun, h1 « Mes contributions RETEX », plus de surtitre maison', async () => {
    const { MesContributionsRetexPage } = await import('../src/incidents/MesContributionsRetex');
    const html = rendre(createElement(MesContributionsRetexPage), '/retex', '/retex/:incident?');
    const { page } = enTeteCommun(html);
    expect(html).toMatch(/<h1[^>]*>Mes contributions RETEX<\/h1>/);
    expect(html).not.toContain('retex-surtitre');
    expect(page.enfants.some((n) => n.classes.includes('retex-espace'))).toBe(true);
  });

  it('onglet RETEX d’une fiche d’incident : son en-tête reste un titre de section (h2)', async () => {
    const { EnteteRetex } = await import('../src/incidents/RetexHabillage');
    const html = rendre(
      createElement(EnteteRetex, { surtitre: 'Retour d’expérience · INC-FICTIF', titre: 'Chronologie' }),
    );
    expect(html).toMatch(/<h2 class="retex-entete__titre">Chronologie<\/h2>/);
    expect(html).not.toContain('<h1');
  });

  it('Mon compte : h1 dans l’en-tête commun, le nom en description', async () => {
    const { AccountPage } = await import('../src/pages/Account');
    const html = rendre(createElement(AccountPage), '/account');
    const { entete } = enTeteCommun(html);
    expect(entete).toBeDefined();
    expect(html).toMatch(/<h1[^>]*>Mon compte<\/h1>/);
    expect(html).toContain('Personne Fictive (personne.fictive)');
  });

  it('Administration : h1 dans l’en-tête commun, présence à droite (actions)', async () => {
    const { AdminPage } = await import('../src/pages/Admin');
    const html = rendre(createElement(AdminPage), '/admin/murs', '/admin/:tab?');
    enTeteCommun(html);
    expect(html).toMatch(/<h1[^>]*>Administration<\/h1>/);
    expect(source('pages/Admin.tsx')).toContain(
      '<PageHeader title="Administration" actions={<PresenceBar resource="admin" />} />',
    );
  });

  it('Flux vers l’extérieur : h1 dans l’en-tête commun', async () => {
    const { QuestionsFluxPage } = await import('../src/pages/QuestionsFlux');
    const html = rendre(createElement(QuestionsFluxPage), '/installation/flux-externes');
    enTeteCommun(html);
    expect(html).toMatch(/<h1[^>]*>Flux vers l’extérieur<\/h1>/);
    const flux = source('pages/QuestionsFlux.tsx');
    expect(flux).not.toContain('<Title order={1}>');
    expect(flux.match(/<PageHeader title=/g)).toHaveLength(3);
  });

  it('Documents (autres styles) : h1 dans l’en-tête commun, présence à droite', async () => {
    const { DocumentsPage } = await import('../src/pages/Documents');
    const html = rendre(createElement(DocumentsPage), '/documents', '/documents/:id?');
    enTeteCommun(html);
    expect(html).toMatch(/<h1[^>]*>Documents et liens<\/h1>/);
  });

  it('Veille réglementaire (« Verre ») : un seul surtitre (la famille), la dernière collecte sous le titre', async () => {
    const vr = source('veille-reglementaire/VeilleReglementaire.tsx');
    expect(vr).not.toContain('className="vr-verre__surtitre"');
    expect(vr).toMatch(/<PageHeader\s+title="Veille réglementaire"\s+description=\{/);
    expect(vr).toContain('Dernière collecte le <span className="horodatage">{fmtDate(s.derniereCollecteLe)}</span>');
    expect(vr).toContain("'Dernière collecte : jamais'");
    const { VeilleReglementairePage } = await import('../src/veille-reglementaire/VeilleReglementaire');
    etat.verre = true;
    const html = rendre(createElement(VeilleReglementairePage), '/veille-reglementaire');
    expect(html).toContain('class="vr-verre"');
    enTeteCommun(html);
    expect(html).not.toContain('vr-verre__surtitre');
  });

  it('Page : une classe ajoutée va sur la page elle-même ; rendu inchangé sans elle', () => {
    expect(renderToStaticMarkup(createElement(Page, { children: 'x' }))).toBe('<div class="page">x</div>');
    expect(renderToStaticMarkup(createElement(Page, { variant: 'formulaire', children: 'x' }))).toBe(
      '<div class="page page--formulaire">x</div>',
    );
    expect(
      renderToStaticMarkup(createElement(Page, { className: 'carte-page carte-plein-ecran', children: 'x' })),
    ).toBe('<div class="page carte-page carte-plein-ecran">x</div>');
  });

  it('aucun titre de page nu (Title order={1}) dans les pages de la coquille', () => {
    for (const f of ['pages/Admin.tsx', 'pages/Account.tsx', 'pages/QuestionsFlux.tsx', 'pages/Documents.tsx'])
      expect(source(f), f).not.toContain('order={1}');
  });
});
