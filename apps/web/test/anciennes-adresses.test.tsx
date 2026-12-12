/* Anciennes adresses de l'Administration (critique Verre, constat F86, décision du RSSI du 12/12/2026) : /admin/<onglet> et
   /parametres/<section> mènent à la carte correspondante de « Plateforme » ou « Configuration système », recherche et
   fragment compris ; /parametres/configuration-grc et /admin/system (synthèse d'exploitation sans carte) restent des pages ;
   la redirection n'ouvre aucun droit. Rendu statique sans réseau, données fictives. */
import type { Action, Module } from '@suivi/shared';
import { SETTINGS_SECTIONS } from '@suivi/shared';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { cartesVisibles, type Cote } from '../src/administration-droits';
import {
  adresseActuelle,
  cibleAncienneAdresse,
  ONGLETS_ADMIN,
  ONGLETS_ADMIN_SERVIS,
  RedirectionAncienneAdresse,
  SECTIONS_PARAMETRES,
} from '../src/anciennes-adresses';
import { canAdminArea } from '../src/session';

// Navigate ne s'exécute pas dans un rendu statique : il est remplacé par un témoin qui montre sa cible.
vi.mock('react-router', async (original) => ({
  ...(await original<Record<string, unknown>>()),
  Navigate: ({ to, replace }: { to: string; replace?: boolean }) =>
    createElement('a', { 'data-to': to, 'data-replace': String(!!replace) }),
}));

const source = (f: string) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const tout = () => true;
const sauf =
  (...retires: [Module, Action][]) =>
  (m: Module, a: Action) =>
    !retires.some(([rm, ra]) => rm === m && ra === a);

/** Côté et identifiant de carte d'une adresse /plateforme/<id> ou /systeme/<id> (identifiant absent : la page seule). */
const carte = (adresse: string): { cote: Cote; id?: string } => {
  const [, cote, id] = adresse.split('/') as [string, Cote, string | undefined];
  return { cote, id };
};

/** Cartes de DEFINITIONS (Administration.tsx) : côté et présence d'un détail en fenêtre. */
const DEFINITIONS = (() => {
  const admin = source('pages/Administration.tsx');
  const bloc = admin.slice(admin.indexOf('const DEFINITIONS'), admin.indexOf('export const COTES'));
  return new Map(
    bloc
      .split(/\n {2}\{\n/)
      .slice(1)
      .map((b) => {
        const m = /id: '([^']+)',\s*cote: '(plateforme|systeme)'/.exec(b)!;
        return [m[1]!, { cote: m[2] as Cote, detail: /\n {4}detail:/.test(b) }] as const;
      }),
  );
})();

const ATTENDU: [ancienne: string, carte: string][] = [
  ['/admin', '/plateforme/utilisateurs'],
  ['/admin/users', '/plateforme/utilisateurs'],
  ['/admin/groups', '/plateforme/groupes'],
  ['/admin/fonctions', '/plateforme/fonctions'],
  ['/admin/roles', '/plateforme/roles'],
  ['/admin/murs', '/plateforme/murs'],
  ['/admin/import', '/plateforme/import'],
  ['/admin/sessions', '/systeme/sessions'],
  ['/admin/audit', '/systeme/journal'],
  ['/admin/versions', '/systeme/sauvegardes'],
  ['/parametres', '/plateforme'],
  ['/parametres/general', '/plateforme/general'],
  ['/parametres/cycle', '/plateforme/cycle'],
  ['/parametres/referentiels', '/plateforme/referentiels'],
  ['/parametres/apparence', '/plateforme/apparence'],
  ['/parametres/notifications', '/plateforme/notifications'],
  ['/parametres/import_export', '/plateforme/import'],
  ['/parametres/sauvegardes', '/systeme/sauvegardes'],
  ['/parametres/conservation', '/plateforme/conservation'],
  ['/parametres/courriel', '/systeme/courriel'],
  ['/parametres/securite', '/systeme/securite'],
  ['/parametres/etablissement', '/plateforme/etablissement'],
];

describe('anciennes adresses : correspondance', () => {
  it('chaque onglet d’administration et chaque section de paramètres mène à sa carte', () => {
    for (const [ancienne, cible] of ATTENDU)
      expect([ancienne, cibleAncienneAdresse(ancienne)]).toEqual([ancienne, cible]);
  });

  it('couvre tous les onglets de l’ancien écran et toutes les sections de paramètres, sans clé en trop', () => {
    const onglets = [...source('pages/Admin.tsx').matchAll(/\[\s*'([\w-]+)',\s*'[^']*',\s*'\w+'\s*\]/g)].map(
      (m) => m[1],
    );
    expect(onglets.length).toBe(10);
    expect([...Object.keys(ONGLETS_ADMIN), ...ONGLETS_ADMIN_SERVIS].sort()).toEqual([...onglets].sort());
    expect(Object.keys(ONGLETS_ADMIN).filter((o) => ONGLETS_ADMIN_SERVIS.includes(o))).toEqual([]);
    expect(Object.keys(SECTIONS_PARAMETRES).sort()).toEqual([...SETTINGS_SECTIONS].sort());
  });

  it('chaque cible est une carte existante du bon côté, qui s’ouvre en fenêtre (ou la page du côté)', () => {
    for (const cible of [...Object.values(ONGLETS_ADMIN), ...Object.values(SECTIONS_PARAMETRES)]) {
      const { cote, id } = carte(cible);
      expect(['plateforme', 'systeme'], cible).toContain(cote);
      if (id === undefined) continue;
      expect(DEFINITIONS.get(id), cible).toEqual({ cote, detail: true });
    }
  });

  it('la Configuration GRC et la synthèse d’exploitation restent des pages, et une autre adresse n’est pas touchée', () => {
    expect(ONGLETS_ADMIN_SERVIS).toEqual(['system']);
    for (const adresse of [
      '/admin/system',
      '/admin/system/',
      '/parametres/configuration-grc',
      '/parametres/configuration-grc/',
      '/parametres/configuration-grc/risk',
      '/plateforme/utilisateurs',
      '/systeme',
      '/administration',
      '/parametres-fictifs',
      '/admin/users/fictif',
      '/pilotage/configuration',
      'admin/users',
    ])
      expect([adresse, cibleAncienneAdresse(adresse)]).toEqual([adresse, undefined]);
    expect(adresseActuelle('/parametres/configuration-grc/risk?x=1')).toBe('/parametres/configuration-grc/risk?x=1');
    expect(adresseActuelle('/pilotage/synthese#bas')).toBe('/pilotage/synthese#bas');
    expect(adresseActuelle('/admin/system?x=1')).toBe('/admin/system?x=1');
  });

  it('onglet ou section inconnus : la page « Plateforme », sans fenêtre ; barre finale tolérée', () => {
    expect(cibleAncienneAdresse('/admin/onglet-inexistant')).toBe('/plateforme');
    expect(cibleAncienneAdresse('/admin/constructor')).toBe('/plateforme');
    expect(cibleAncienneAdresse('/parametres/inexistant')).toBe('/plateforme');
    expect(cibleAncienneAdresse('/parametres/toString')).toBe('/plateforme');
    expect(cibleAncienneAdresse('/admin/')).toBe('/plateforme/utilisateurs');
    expect(cibleAncienneAdresse('/parametres/securite/')).toBe('/systeme/securite');
  });

  it('un lien garde sa recherche et son fragment', () => {
    expect(adresseActuelle('/admin/audit?action=auth.account_locked#ligne-1')).toBe(
      '/systeme/journal?action=auth.account_locked#ligne-1',
    );
    expect(adresseActuelle('/admin#haut')).toBe('/plateforme/utilisateurs#haut');
    expect(adresseActuelle('/parametres?x=1')).toBe('/plateforme?x=1');
  });
});

describe('anciennes adresses : redirection', () => {
  const rendre = (adresse: string, motif: string, sinon?: string) =>
    renderToStaticMarkup(
      createElement(
        MemoryRouter,
        { initialEntries: [adresse] },
        createElement(
          Routes,
          null,
          createElement(Route, {
            path: motif,
            element: createElement(RedirectionAncienneAdresse, { sinon: sinon && createElement('main', null, sinon) }),
          }),
        ),
      ),
    );

  it('remplace l’adresse (sans entrée d’historique) par la carte, recherche et fragment compris', () => {
    expect(rendre('/admin/users?filtre=fictif#ligne', '/admin/:tab?')).toBe(
      '<a data-to="/plateforme/utilisateurs?filtre=fictif#ligne" data-replace="true"></a>',
    );
    expect(rendre('/admin', '/admin/:tab?')).toContain('data-to="/plateforme/utilisateurs"');
    expect(rendre('/parametres/securite#mots-de-passe', '/parametres/:section?')).toContain(
      'data-to="/systeme/securite#mots-de-passe"',
    );
    expect(rendre('/parametres', '/parametres/:section?')).toContain('data-to="/plateforme"');
  });

  it('une adresse encore servie affiche l’écran historique, les autres sont redirigées malgré lui', () => {
    expect(rendre('/admin/system', '/admin/:tab?', 'Écran historique')).toBe('<main>Écran historique</main>');
    expect(rendre('/admin/groups', '/admin/:tab?', 'Écran historique')).toBe(
      '<a data-to="/plateforme/groupes" data-replace="true"></a>',
    );
    // Sans écran de repli, jamais de boucle : la page « Plateforme ».
    expect(rendre('/admin/system', '/admin/:tab?')).toContain('data-to="/plateforme"');
  });

  it('les routes : redirections à la place des écrans historiques, /admin toujours sous la garde d’administration', () => {
    const main = source('main.tsx');
    expect(main).not.toContain('<SettingsPage');
    expect(main.match(/<AdminPage \/>/g)).toHaveLength(1);
    expect(main).toContain("{ path: '/parametres/:section?', element: <RedirectionAncienneAdresse /> },");
    expect(main.replace(/\s+/g, ' ')).toContain(
      "{ element: <RequireAdministration />, children: [{ path: '/admin/:tab?', element: <RedirectionAncienneAdresse sinon={<AdminPage />} /> }], },",
    );
    // La Configuration GRC reste une page, déclarée avant la redirection des paramètres.
    const grc = main.indexOf("{ path: '/parametres/configuration-grc/:kind?', element: <ConfigurationGrcPage /> },");
    expect(grc).toBeGreaterThan(0);
    expect(grc).toBeLessThan(main.indexOf("path: '/parametres/:section?'"));
  });
});

describe('anciennes adresses : aucun droit contourné', () => {
  it('la page à cartes n’ouvre qu’une carte visible pour la personne, et renvoie à l’accueil sans carte', () => {
    const admin = source('pages/Administration.tsx');
    expect(admin).toContain('const cartes = cartesDuCote(can, cote);');
    expect(admin).toContain('if (!cartes.length) return <Navigate to="/" replace />;');
    expect(admin).toContain('const ouverte = cartes.find((c) => c.id === carte && c.detail);');
  });

  it('sans le droit de l’ancien onglet (ni la garde d’administration), la carte cible reste fermée', () => {
    const droits = Object.fromEntries(
      [...source('pages/Admin.tsx').matchAll(/\[\s*'([\w-]+)',\s*'[^']*',\s*'(\w+)'\s*\]/g)].map((m) => [m[1], m[2]]),
    ) as Record<string, Module>;
    for (const [onglet, cible] of Object.entries(ONGLETS_ADMIN)) {
      const { cote, id } = carte(cible);
      const peut = sauf([droits[onglet]!, 'lire']);
      expect(id, onglet).toBeDefined();
      expect([onglet, cartesVisibles(peut, cote).includes(id!)]).toEqual([onglet, false]);
    }
    // Garde d'administration inchangée : sans administration ni import, /admin renvoie à l'accueil avant toute redirection.
    expect(canAdminArea(sauf(['administration', 'lire'], ['import_export', 'lire']))).toBe(false);
  });

  it('sans le droit d’une section de paramètres, la carte cible reste fermée ou n’en montre pas le réglage', () => {
    // Droit qui conditionnait la section dans l'ancien écran, en plus de la lecture des paramètres.
    const module: Partial<Record<string, Module>> = {
      cycle: 'audit',
      referentiels: 'conformite',
      etablissement: 'conformite',
      import_export: 'import_export',
    };
    for (const [section, cible] of Object.entries(SECTIONS_PARAMETRES)) {
      const { cote, id } = carte(cible);
      const ferme = (peut: (m: Module, a: Action) => boolean) => !cartesVisibles(peut, cote).includes(id!);
      if (module[section]) expect([section, ferme(sauf([module[section], 'lire']))]).toEqual([section, true]);
      // Carte ouverte sans la lecture des paramètres (sauvegardes, import) : le réglage de la section y est conditionné.
      if (!ferme(sauf(['parametres', 'lire'])))
        expect(source('pages/Administration.tsx'), section).toContain(
          `{can('parametres', 'lire') && <SectionLoader section="${section}"`,
        );
    }
    expect(cartesVisibles(tout, 'plateforme').length).toBeGreaterThan(0);
  });
});
