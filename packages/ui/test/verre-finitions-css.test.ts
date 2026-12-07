/* Finitions du style « Verre » (décision du RSSI du 02/12/2026 : « une plateforme claire, épurée et professionnelle, de la
   qualité plutôt que de la quantité ») : mini-menu des fiches, tableau des comptes, barre de filtres sur une ligne, aide
   « ? » dans l'en-tête, connexion en mode clair, pied des fenêtres, espacement sous la barre de sous-pages. La teinte
   « Nuit technique » (pied et onglets à deux niveaux qui lui étaient propres) est retirée le 06/12/2026 : les tests qui
   la vérifiaient vérifient désormais son absence. Chaque règle est limitée au style « Verre » : les styles « Sauge » et « Clair
   bleuté » ne changent pas. */
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrast } from '../src/tokens.ts';

const lire = (f: string) =>
  readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ');
const verre = lire('verre.css');
const clair = lire('verre-clair.css');
const finitions = verre.slice(verre.indexOf('.fiche-mini-menu > button {') - 30);

/** Sélecteurs d'une liste, séparés aux virgules de premier niveau (hors parenthèses de :is(), :not(), :has()). */
function selecteurs(prelude: string): string[] {
  const out: string[] = [];
  let profondeur = 0,
    debut = 0;
  for (let k = 0; k < prelude.length; k++) {
    if (prelude[k] === '(') profondeur++;
    else if (prelude[k] === ')') profondeur--;
    else if (prelude[k] === ',' && profondeur === 0) {
      out.push(prelude.slice(debut, k).trim());
      debut = k + 1;
    }
  }
  out.push(prelude.slice(debut).trim());
  return out;
}

/** Corps de la règle dont le sélecteur (blancs normalisés) se termine par `fin` ; vide si absente. */
function corps(css: string, fin: string): string {
  const i = css.indexOf(`${fin} {`);
  if (i < 0) return '';
  return css.slice(i + fin.length + 2, css.indexOf('}', i));
}

describe('finitions : style « Verre » seulement', () => {
  it("la section existe et chacune de ses règles commence par html[data-style='verre']", () => {
    expect(finitions.length).toBeGreaterThan(500);
    const preludes = [...finitions.matchAll(/(?:^|[};])\s*([^{};@]+)\{/g)].map((m) => m[1]!.trim());
    expect(preludes.length).toBeGreaterThan(10);
    for (const p of preludes) for (const sel of selecteurs(p)) expect(sel, sel).toMatch(/^html\[data-style='verre'\]/);
  });
});

describe('mini-menu des fiches : titre entier, coupé seulement faute de place', () => {
  it('le bouton peut rétrécir ; le titre se coupe par des points de suspension, sur une ligne', () => {
    expect(corps(verre, "html[data-style='verre'] .fiche-mini-menu > button")).toMatch(/flex: 0 1 auto;/);
    const titre = corps(verre, "html[data-style='verre'] .fiche-mini-menu .fiche-mini-menu__titre");
    expect(titre).toMatch(/text-overflow: ellipsis;/);
    expect(titre).toMatch(/white-space: nowrap;/);
    expect(titre).toMatch(/overflow: hidden;/);
    // Le titre n'hérite pas de l'opacité réduite du numéro de partie (neon-fiches-pages.css).
    expect(titre).toMatch(/opacity: 1;/);
  });
});

describe('tableau des comptes : nom du compte sur une ligne', () => {
  it('nom, en-têtes et pastilles sans retour à la ligne ; commandes repliables', () => {
    expect(
      corps(
        verre,
        "html[data-style='verre'] .table-comptes .mantine-Table-td:first-child > .mantine-Text-root:first-child",
      ),
    ).toMatch(/white-space: nowrap;/);
    expect(
      corps(
        verre,
        "html[data-style='verre'] .table-comptes :is(.mantine-Table-th, .mantine-Badge-root, .mantine-Badge-label)",
      ),
    ).toMatch(/white-space: nowrap;/);
    expect(
      corps(
        verre,
        "html[data-style='verre'] .table-comptes .mantine-Table-td:last-child > .mantine-Group-root.mantine-Group-root",
      ),
    ).toMatch(/flex-wrap: wrap;/);
  });
});

describe('barre de filtres des listes : une ligne quand elle tient', () => {
  it('ligne de recherche et puces côte à côte, repli en bloc ; la recherche garde sa largeur utile', () => {
    expect(corps(verre, "html[data-style='verre'] .liste-outils")).toMatch(/flex-flow: row wrap;/);
    const ligne = corps(verre, "html[data-style='verre'] .liste-outils > .liste-outils__ligne");
    expect(ligne).toMatch(/flex: 1 1 auto;/);
    expect(ligne).toMatch(/min-inline-size: min\(100%, var\(--suivi-champ-l\)\);/);
    expect(corps(verre, "html[data-style='verre'] .liste-outils > .liste-puces")).toMatch(/flex: 0 1 auto;/);
    // Aucun « order » : l'ordre affiché reste celui du clavier.
    expect(finitions).not.toMatch(/\border:/);
  });
});

describe('aide « ? » : dans l’en-tête de la page ou à droite du titre de section', () => {
  it('l’aide de page se place après les actions, le titre garde la gauche', () => {
    expect(
      corps(verre, "html[data-style='verre'] .page-header:has(> .page-header__aide) > .page-header__titre"),
    ).toMatch(/margin-inline-end: auto;/);
    expect(corps(verre, "html[data-style='verre'] .page-header > .page-header__aide")).toMatch(/flex: none;/);
  });

  it('l’aide de section suit son titre, centrée sur lui', () => {
    expect(corps(verre, "html[data-style='verre'] .titre-explique.titre-explique")).toMatch(
      /justify-content: flex-start;/,
    );
    expect(corps(verre, "html[data-style='verre'] .titre-explique > .a-propos[data-aide]")).toMatch(
      /align-self: center;/,
    );
  });
});

describe('fenêtres : rien sous le pied collant', () => {
  it('le retrait bas du corps est rogné quand le corps a un pied, hors fiches découpées en parties', () => {
    const regle =
      /html\[data-style='verre'\] :is\(\.mantine-Modal-content, \.mantine-Drawer-content:not\(\.nav-tiroir\)\):not\(\[data-fiche-paginee\]\) > :is\(\.mantine-Modal-body, \.mantine-Drawer-body\):has\( \.fenetre-actions, > \.mantine-Stack-root > \.mantine-Group-root:last-child > \.mantine-Button-root \) \{([^}]*)\}/.exec(
        verre,
      );
    expect(regle?.[1]).toMatch(/clip-path: inset\(0 0 var\(--suivi-padding-dialogue\) 0\);/);
  });

  it('Nuit technique sombre retirée : le pied reste posé sur la surface opaque de Verre violet', () => {
    expect(verre).toMatch(
      /:is\( ?\.fenetre-actions, \.mantine-Stack-root > \.mantine-Group-root:last-child:has\(> \.mantine-Button-root\)[^{]*\{ margin-block-end: 0\.5rem;[^}]*background: var\(--verre-surface\), var\(--verre-surface-opaque\);/,
    );
    // Plus de pied bleu pétrole propre à la teinte Nuit.
    expect(verre).not.toContain('rgba(10, 30, 42, 0.9)');
    expect(verre).not.toContain("data-teinte='nuit'");
  });
});

describe('menu épuré : deux niveaux d’onglets et rythme régulier', () => {
  const portee =
    "html[data-style='verre'][data-teinte='nuit'][data-menu-verre='epure'][data-mantine-color-scheme='light'] .app-main .onglets-rubriques";

  it('Nuit technique claire retirée : la rangée des rubriques garde le rendu de Verre violet, sans segment propre', () => {
    expect(existsSync(new URL('../src/verre-nuit.css', import.meta.url))).toBe(false);
    // Plus aucune règle de segment ni de soulignement propre à une teinte, en clair comme en sombre.
    for (const [nom, feuille] of [
      ['verre.css', verre],
      ['verre-clair.css', clair],
      ['verre-sobre.css', lire('verre-sobre.css')],
    ] as const) {
      expect(feuille, nom).not.toContain(portee);
      expect(feuille, nom).not.toContain('nuit-rayon-commande');
      expect(feuille.match(/\[data-teinte='nuit'\][^{]*\.onglets-rubriques/g), nom).toBeNull();
    }
    // La rangée des rubriques reste habillée par la règle commune de Verre violet (soulignement de l'onglet actif).
    expect(verre).toContain(
      "html[data-style='verre'] :is(.app-main .onglets-rubriques, .mantine-Tabs-list:not([data-orientation='vertical']), .retex-onglets, .as-tabs) {",
    );
  });

  it('barre de sous-pages : plus de double espacement (16 + 24 px) dans les pages en colonne espacée', () => {
    expect(
      corps(
        verre,
        "html[data-style='verre'][data-menu-verre='epure'] .app-main:is( [data-famille='organisation'], [data-famille='pilotage'], [data-famille='risques'], [data-famille='documents'] ):has(> .page > .page-header) > .sous-pages",
      ),
    ).toMatch(/margin-block-end: 0;/);
    // Ailleurs, la marge de la barre reste celle de l'essai (16 px).
    expect(verre).toMatch(
      /\.app-main > \.sous-pages \{ display: flex; flex-wrap: wrap; column-gap: 1\.75rem; margin-block-end: var\(--mantine-spacing-md\);/,
    );
  });
});

describe('connexion : le mode clair donne une carte de verre blanc', () => {
  const p = "html[data-style='verre'][data-mantine-color-scheme='light']";

  it('fond clair, carte blanche à bord fin, texte foncé', () => {
    expect(corps(clair, `${p} .auth-wrap.auth-connexion`)).toMatch(
      /background: var\(--verre-halos\), var\(--verre-fond-page\);/,
    );
    const panneau = corps(clair, `${p} .auth-connexion > .auth-panneau`);
    expect(panneau).toMatch(/background: var\(--verre-surface\);/);
    expect(panneau).toMatch(/color: var\(--verre-texte\);/);
    expect(panneau).toMatch(/--mantine-color-text: var\(--verre-texte\);/);
    expect(corps(clair, `${p} .auth-connexion .auth-verre-titre`)).toMatch(/color: var\(--verre-texte-fort\);/);
  });

  it('champs creux blancs et bouton principal plein, texte blanc', () => {
    const champs = corps(clair, `${p} .auth-connexion :is(.auth-carte--identifiant, .auth-carte--mot-de-passe)`);
    expect(champs).toMatch(/--suivi-nav-fond: var\(--verre-creux-fond\);/);
    expect(champs).toMatch(/--suivi-nav-texte: var\(--verre-texte\);/);
    expect(clair).toMatch(
      /\.auth-connexion \.auth-carte--valider, [^{]*\{ border-color: var\(--verre-primaire-bord\); background: var\(--verre-primaire\); color: #ffffff;/,
    );
  });

  it('contrastes AA des couleurs du mode clair (jetons de verre.css)', () => {
    const blocClair = verre.slice(verre.indexOf("html[data-style='verre'][data-mantine-color-scheme='light'] {"));
    const jeton = (nom: string) => new RegExp(`${nom}: (#[0-9a-f]{6});`).exec(blocClair)?.[1] ?? '';
    const fond = jeton('--verre-fond-page');
    expect(fond).toBe('#eef0f6');
    for (const t of ['--verre-texte', '--verre-texte-fort', '--verre-secondaire'])
      expect(contrast(jeton(t), '#ffffff'), t).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#ffffff', jeton('--verre-primaire-bord'))).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#1f3311', '#ffffff')).toBeGreaterThanOrEqual(4.5);
  });
});
