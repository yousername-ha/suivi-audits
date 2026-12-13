/* Critique Verre, lot M (11/12/2026) : menu, coquille et navigation. Un seul contrôle du thème (F22), libellés courts de
   la rangée « Compte et administration » (F23), recherche du menu étendue et focus sur le titre (F24), titres alignés sur
   le menu (F56), aide « ? » des pages du Pilotage (F70), zone des familles défilable (F76), /login avec une session ouverte
   (F78), famille dépliée sans marque d'entrée active (F80), lien d'évitement et familles en boutons (F81), réglage
   « Barre bleu nuit » retiré (F89), sommaire du guide (F94), page de l'assistant (F95), destinations à la ligne (F99).
   Rendu statique, lecture de source et de feuilles de style ; personne et données fictives, sans réseau. */
import { MantineProvider } from '@mantine/core';
import { DEFAULT_PREFERENCES, type MeOut, type Permission } from '@suivi/shared';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { articleDuGuide, ancreArticle } from '../src/components/AideGuide';
import { ATTENTE_TITRE_MS, DELAI_FOCUS_TITRE_MS, focaliserTitre } from '../src/components/focus-titre';
import { pagesDuMenu, trouverPages, type PageMenu } from '../src/components/recherche-menu';
import { HELP_ARTICLES, type HelpArticle } from '../src/help';
import { FAMILLES, famillesVisibles } from '../src/navigation';
import { titreRubrique } from '../src/pages/Pilotage';

const ME = {
  stage: 'ok',
  user: { id: 'u-fictif', username: 'personne.fictive', displayName: 'Personne Fictive', sso: false },
  permissions: ['pilotage:lire', 'documents:lire'],
  preferences: undefined,
  passwordMinLength: 12,
  appearance: { style: 'verre', theme: 'clair', densite: 'confort' },
  orgName: 'Organisation fictive',
  version: 'test',
} as unknown as MeOut;
vi.mock('../src/session', async (original) => ({
  ...(await original<Record<string, unknown>>()),
  useMe: () => ME,
  useCan: () => () => true,
  useStyleVerre: () => true,
  usePreferences: () => ({ prefs: DEFAULT_PREFERENCES, save: async () => undefined }),
}));

const source = (f: string) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const feuille = (f: string) =>
  readFileSync(new URL(`../../../packages/ui/src/${f}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const layout = source('components/Layout.tsx');

/* ------------------------------------------------------------------ F24 : recherche du menu */
describe('F24 : la recherche du menu trouve rubriques, onglets, cartes et anciens noms', () => {
  const tout = () => true;
  const pages = pagesDuMenu({
    accueil: [{ to: '/', label: 'Tableau de bord', groupe: 'Espace de travail' }],
    familles: famillesVisibles(tout),
    compte: [
      {
        to: '/plateforme',
        label: 'Plateforme',
        groupe: 'Compte et administration',
        motsCles: 'Paramètres Administration',
      },
      {
        to: '/systeme',
        label: 'Configuration système',
        groupe: 'Compte et administration',
        motsCles: 'Administration',
      },
    ],
    cartes: [
      { to: '/plateforme/utilisateurs', label: 'Utilisateurs', groupe: 'Plateforme' },
      { to: '/systeme/sauvegardes', label: 'Sauvegardes', groupe: 'Configuration système' },
    ],
  });
  const premiers = (saisie: string) => trouverPages(pages, saisie).map((p) => p.to);

  it('les rubriques de chaque destination sont proposées, avec leur destination en groupe', () => {
    const failles = pages.find((p) => p.to === '/vulnerabilites/failles');
    expect(failles).toEqual({
      to: '/vulnerabilites/failles',
      label: 'Failles détectées',
      groupe: 'Risques · Vulnérabilités',
    });
    expect(premiers('failles')[0]).toBe('/vulnerabilites/failles');
    expect(premiers('registre des risques')).toEqual(['/pilotage/risques']);
  });

  it('un onglet court (« Vue compacte ») trouve sa rubrique', () => {
    expect(premiers('compacte')).toEqual(['/pilotage/indicateurs']);
  });

  it('les cartes de Plateforme et de Configuration système sont proposées', () => {
    expect(premiers('utilisateurs')).toEqual(['/plateforme/utilisateurs']);
    expect(premiers('sauvegardes')).toEqual(['/systeme/sauvegardes']);
  });

  it('« Paramètres » et « Administration » mènent aux deux pages de cartes', () => {
    expect(premiers('paramètres')).toContain('/plateforme');
    expect(premiers('administration')).toEqual(expect.arrayContaining(['/plateforme', '/systeme']));
  });

  it('une adresse n’apparaît qu’une fois (destination et première rubrique)', () => {
    const r = trouverPages(pages, 'risques');
    expect(new Set(r.map((p) => p.to)).size).toBe(r.length);
    expect(r[0]).toMatchObject({ to: '/pilotage/risques', label: 'Gestion des risques' });
  });

  it('la recherche ne reçoit que ce que la personne lit : sans droit, aucune rubrique des Vulnérabilités', () => {
    const lecteur = pagesDuMenu({
      accueil: [],
      familles: famillesVisibles((m) => m === 'pilotage'),
      compte: [],
      cartes: [],
    });
    expect(lecteur.some((p: PageMenu) => p.to.startsWith('/vulnerabilites'))).toBe(false);
  });

  it('la coquille construit les pages avec les cartes visibles et ses mots usuels', () => {
    expect(layout).toContain('const pagesMenu = pagesDuMenu({');
    expect(layout).toMatch(/cartesDuCote\(can, cote\)\.map\(\(c\) => \(\{/);
    expect(layout).toContain("'Paramètres Administration'");
    expect(layout).toContain('<RechercheMenu pages={pagesMenu} onAller={allerDepuisRecherche} />');
  });
});

describe('F24 : après une page ouverte par la recherche, le focus va sur son titre', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  const titre = () => {
    const attributs = new Map<string, string>();
    return {
      focus: vi.fn(),
      hasAttribute: (n: string) => attributs.has(n),
      setAttribute: (n: string, v: string) => void attributs.set(n, v),
      attributs,
    };
  };

  it('le titre présent reçoit le focus après le retour du focus d’une fenêtre fermée, hors de l’ordre du clavier', () => {
    vi.useFakeTimers();
    const h1 = titre();
    focaliserTitre({ querySelector: (s) => (s === 'h1' ? h1 : null) });
    expect(DELAI_FOCUS_TITRE_MS).toBeGreaterThan(10);
    vi.advanceTimersByTime(DELAI_FOCUS_TITRE_MS - 1);
    expect(h1.focus).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(h1.focus).toHaveBeenCalledTimes(1);
    expect(h1.attributs.get('tabindex')).toBe('-1');
  });

  it('une fenêtre ouverte par la page garde le focus : le titre ne le lui reprend pas (revue de code du 11/12/2026)', () => {
    vi.useFakeTimers();
    vi.stubGlobal('document', { querySelector: (s: string) => (s.includes('dialog') ? {} : null) });
    const h1 = titre();
    focaliserTitre({ querySelector: (s) => (s === 'h1' ? h1 : null) });
    vi.advanceTimersByTime(DELAI_FOCUS_TITRE_MS);
    expect(h1.focus).not.toHaveBeenCalled();
  });

  it('une page encore en chargement : le titre est attendu, puis l’attente s’arrête', () => {
    vi.useFakeTimers();
    const observateurs: { rappel: () => void; coupe: boolean }[] = [];
    vi.stubGlobal(
      'MutationObserver',
      class {
        o: { rappel: () => void; coupe: boolean };
        constructor(rappel: () => void) {
          this.o = { rappel, coupe: false };
          observateurs.push(this.o);
        }
        observe() {}
        disconnect() {
          this.o.coupe = true;
        }
      },
    );
    let present: ReturnType<typeof titre> | null = null;
    focaliserTitre({ nodeType: 1, querySelector: () => present });
    vi.advanceTimersByTime(DELAI_FOCUS_TITRE_MS);
    expect(observateurs).toHaveLength(1);
    present = titre();
    observateurs[0]!.rappel();
    expect(present.focus).toHaveBeenCalledTimes(1);
    expect(observateurs[0]!.coupe).toBe(true);
    // Sans titre, l'observation s'arrête au bout de l'attente.
    focaliserTitre({ nodeType: 1, querySelector: () => null });
    vi.advanceTimersByTime(DELAI_FOCUS_TITRE_MS + ATTENTE_TITRE_MS);
    expect(observateurs[1]!.coupe).toBe(true);
  });

  it('une nouvelle navigation abandonne l’attente précédente', () => {
    vi.useFakeTimers();
    const h1 = titre();
    const annuler = focaliserTitre({ querySelector: () => h1 });
    annuler();
    vi.advanceTimersByTime(DELAI_FOCUS_TITRE_MS * 2);
    expect(h1.focus).not.toHaveBeenCalled();
  });

  it('la coquille focalise le titre au changement de page qui suit la recherche', () => {
    expect(layout).toContain("annulerFocusTitre.current = focaliserTitre(document.getElementById('contenu'));");
    expect(layout).toMatch(/titreApresNavigation\.current = depuis;/);
    expect(layout).toMatch(/void nav\(to\);/);
    // Une navigation bloquée laisse expirer la demande (revue de code du 11/12/2026).
    expect(layout).toContain('if (titreApresNavigation.current === depuis) titreApresNavigation.current = null;');
  });
});

/* ------------------------------------------------------------------ F22 : thème */
describe('F22 : un seul contrôle du thème, Clair, Sombre ou Système', () => {
  it('un seul bouton du thème, dans l’en-tête, qui ouvre les trois choix de Mon compte', () => {
    expect(layout.match(/className="theme-bascule"/g)).toHaveLength(1);
    expect(layout).not.toMatch(/THEME_SUIVANT|nav-commandes/);
    expect(layout).toMatch(/\['clair', 'Clair'\],\s*\['sombre', 'Sombre'\],\s*\['auto', 'Système'\],/);
    expect(layout).toContain('onClick={() => void save({ theme: valeur })}');
    const entete = layout.slice(layout.indexOf('<header className="shell-header"'));
    expect(entete).toContain('className="theme-bascule"');
    // Mon compte propose les mêmes valeurs (même préférence enregistrée).
    const compte = source('pages/Account.tsx');
    expect(compte).toContain("{ value: 'auto', label: 'Système' }");
  });
});

/* ------------------------------------------------------------------ F23 : rangée Compte et administration */
describe('F23 : libellés courts sous les boutons ronds de la rangée', () => {
  it('chaque entrée a un libellé court, rendu sous le bouton hors du rail, invisible aux lecteurs d’écran', () => {
    for (const court of ["'Plateforme', 'plateforme', 'Plateforme'", "'parametres', 'Système'", "'compte', 'Compte'"])
      expect(layout).toContain(court);
    expect(layout).toMatch(
      /\{rangee && !rail && \(\s*<Link to=\{to\} className="nav-rangee__libelle" aria-hidden="true" tabIndex=\{-1\} onClick=\{close\}>/,
    );
  });
  it('verre.css : grille de trois entrées, libellé lisible (13 px au moins, graisse 600)', () => {
    const verre = feuille('verre.css');
    expect(verre).toMatch(
      /\.nav-administration:has\(\.nav-rangee__entree\) \{\s*display: grid;\s*grid-template-columns: repeat\(3, minmax\(0, 1fr\)\);/,
    );
    expect(verre).toMatch(/\.nav-rangee__libelle \{[^}]*font-size: var\(--verre-texte-min\);\s*font-weight: 600;/);
  });
});

/* ------------------------------------------------------------------ F56 : titres */
describe('F56 : le titre de la page est le libellé du menu', () => {
  it('une destination d’une seule rubrique porte le même nom que sa rubrique', () => {
    for (const f of FAMILLES)
      for (const d of f.destinations) if (d.rubriques.length === 1) expect(d.rubriques[0]!.label, d.id).toBe(d.label);
  });
  it('les vues des objectifs et indicateurs prennent le nom de la destination ; les autres rubriques gardent le leur', () => {
    for (const s of ['indicateurs', 'processus', 'objectifs', 'boites'])
      expect(titreRubrique(s)).toBe('Objectifs et indicateurs');
    expect(titreRubrique('risques')).toBe('Registre des risques');
    expect(titreRubrique('actions')).toBe('Plan d’actions');
    expect(source('pages/Pilotage.tsx')).toContain('title={titreRubrique(section)}');
  });
  it('Registres et Cartographie : titres du menu', () => {
    expect(source('registres/Registres.tsx')).toContain('title="Registres et droits"');
    expect(source('pages/Cartographie.tsx')).toContain("const titre = 'Cartographie du SMSI';");
  });
});

/* ------------------------------------------------------------------ F70 : aide « ? » */
describe('F70 : aide « ? » sur les pages du Pilotage qui n’en avaient pas', () => {
  const art = (id: string, link: string, permission?: Permission): HelpArticle => ({
    id,
    title: id,
    link,
    steps: [],
    ...(permission ? { permission } : {}),
  });
  const ARTICLES = [art('pilotage', '/pilotage'), art('controles', '/pilotage/controles'), art('accueil', '/')];

  it('article de l’adresse, sinon du lien parent le plus long, jamais « / » par défaut', () => {
    expect(articleDuGuide('/pilotage/controles', [], ARTICLES)?.id).toBe('controles');
    expect(articleDuGuide('/pilotage/actions', [], ARTICLES)?.id).toBe('pilotage');
    expect(articleDuGuide('/documents', [], ARTICLES)).toBeUndefined();
    expect(articleDuGuide('/', [], ARTICLES)?.id).toBe('accueil');
  });
  it('un article réservé à un droit absent n’est pas proposé', () => {
    const reserve = [art('controles', '/pilotage/controles', 'pilotage:lire')];
    expect(articleDuGuide('/pilotage/controles', [], reserve)).toBeUndefined();
    expect(articleDuGuide('/pilotage/controles', ['pilotage:lire'], reserve)?.id).toBe('controles');
  });
  it('le plan d’actions, les risques et le plan de contrôle trouvent un article du guide', () => {
    const tous = HELP_ARTICLES.flatMap((a) => (a.permission ? [a.permission] : []));
    for (const chemin of ['/pilotage/actions', '/pilotage/risques', '/pilotage/controles'])
      expect(articleDuGuide(chemin, tous), chemin).toBeDefined();
  });
  it('Pilotage : sous le style « Verre », toute rubrique sans aide propre reçoit l’aide du guide', () => {
    const pilotage = source('pages/Pilotage.tsx');
    expect(pilotage).toContain(
      "{verre && !RUBRIQUES_AVEC_AIDE.has(section) && <AideGuide chemin={'/pilotage/' + section} />}",
    );
    for (const s of ['actions', 'risques', 'controles', 'recurrences', 'preuves'])
      expect(pilotage).not.toMatch(new RegExp(`RUBRIQUES_AVEC_AIDE = new Set\\(\\[[^\\]]*'${s}'`));
  });
});

/* ------------------------------------------------------------------ F76 et F99 : menu */
describe('F76 et F99 : zone des familles défilable, destinations à la ligne', () => {
  it('la zone des familles défile seule sur ordinateur, sans déplacer le menu', () => {
    expect(layout).toContain('<Stack gap="2xs" className="nav-familles">');
    expect(feuille('styles.css')).toMatch(
      /@media \(min-width: 64em\) \{\s*\.shell-nav \.nav-familles \{\s*flex: 0 1 auto;\s*min-block-size: 0;\s*margin: calc\(-2 \* var\(--suivi-trait-focus\)\);\s*padding: calc\(2 \* var\(--suivi-trait-focus\)\);\s*overflow-y: auto;/,
    );
  });
  it('les destinations du style « Verre » passent à la ligne au lieu d’être coupées', () => {
    expect(feuille('verre-typo.css')).toMatch(
      /\.nav-destination\s*:is\(\.mantine-NavLink-label, \.nav-libelle\):not\(#_\) \{\s*overflow: visible;\s*text-overflow: clip;\s*white-space: normal;/,
    );
  });
});

/* ------------------------------------------------------------------ F80 et F81 : familles et évitement */
describe('F80 et F81 : familles dépliées sans marque active, lien d’évitement', () => {
  it('verre.css : relief et bulle teintée réservés à la famille de la page repliée ; dépliée, aucun relief', () => {
    const verre = feuille('verre.css');
    expect(verre).not.toContain('.nav-famille:is([data-expanded], [data-active])');
    expect(verre).toMatch(
      /\.nav-neon \.nav-famille\[data-expanded\] \{\s*border-color: transparent;\s*background: none;\s*box-shadow: none;/,
    );
    expect(verre).toContain(
      ".nav-famille[data-active]:not([data-expanded])\n  > .mantine-NavLink-section[data-position='left']",
    );
  });
  it('lien « Aller au contenu » en premier, vers la zone principale focalisable', () => {
    const shell = layout.slice(layout.indexOf('<div className="shell"'));
    expect(shell.indexOf('className="lien-evitement"')).toBeLessThan(shell.indexOf('<div className="shell-top">'));
    expect(layout).toContain('href="#contenu"');
    expect(layout).toMatch(/<main\s+id="contenu"\s+tabIndex=\{-1\}/);
    expect(feuille('styles.css')).toMatch(/\.lien-evitement:focus \{\s*transform: none;/);
  });
});

/* ------------------------------------------------------------------ F78, F89, F95 */
describe('F78, F89 et F95 : connexion, Mon compte, assistant', () => {
  it('F78 : /login avec une session déjà ouverte mène à la page demandée, sans la dernière étape de l’installation', () => {
    const login = source('pages/Login.tsx');
    expect(login).toContain("const [dejaConnecte] = useState(() => me.stage === 'ok');");
    expect(login).toContain("if (me.stage !== 'ok' || dejaConnecte) return;");
    expect(login).toContain('if (dejaConnecte) return <Navigate to={next} replace />;');
  });
  it('F89 : plus de réglage « Barre bleu nuit » dans Mon compte', () => {
    const compte = source('pages/Account.tsx');
    expect(compte).not.toContain('Barre bleu nuit');
    expect(compte).not.toContain('onglets-label');
    // Une seule forme d'onglets : une préférence « pastilles » déjà enregistrée n'est plus appliquée.
    expect(layout).toContain("html.dataset.onglets = 'barre';");
  });
  it('F95 : le suivi de l’assistant allume le tableau de bord, sans se déclarer page courante', () => {
    expect(layout).toContain("const RATTACHEMENT_MENU: Record<string, RegExp> = { '/': /^\\/assistant(?:\\/|$)/ };");
    expect(layout).toContain("aria-current={courante(to) ? 'page' : undefined}");
    const assistant = source('assistant/AssistantPage.tsx');
    expect(assistant).toContain('e && !e.actif');
    expect(assistant).toContain('son panneau de dialogue n’apparaît pas tant qu’il n’est pas activé');
  });
});

/* ------------------------------------------------------------------ F94 : sommaire du guide */
describe('F94 : sommaire fixe du guide d’utilisation', () => {
  it('un sommaire liste les articles affichés, chacun avec son ancre', async () => {
    const { HelpPage } = await import('../src/pages/Help');
    const html = renderToStaticMarkup(
      createElement(
        MantineProvider,
        null,
        createElement(MemoryRouter, { initialEntries: ['/aide'] }, createElement(HelpPage)),
      ),
    );
    expect(html).toContain('aria-label="Sommaire du guide"');
    const lisibles = HELP_ARTICLES.filter((a) => !a.permission || ME.permissions.includes(a.permission));
    expect(lisibles.length).toBeGreaterThan(1);
    for (const a of lisibles) {
      expect(html).toContain(`href="#${ancreArticle(a.id)}"`);
      expect(html).toContain(`id="${ancreArticle(a.id)}"`);
    }
  });
  it('sur ordinateur, le sommaire reste à l’écran pendant la lecture', () => {
    expect(feuille('styles.css')).toMatch(
      /\.aide-disposition > \.aide-sommaire \{\s*position: sticky;\s*inset-block-start: var\(--mantine-spacing-md\);/,
    );
  });
});
