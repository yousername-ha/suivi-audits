/* Essai du menu épuré, variante B (demande du RSSI du 02/12/2026, remplace la variante A du 30/11/2026, branche
   refonte-verre) : choix propre au navigateur, bouton de l'en-tête après ceux des autres essais, en mode sombre comme en
   mode clair ; section de verre.css limitée au style « Verre » et à l'ordinateur : au repos, rail fin de 76 px et page
   élargie ; au survol ou au focus clavier, menu complet par-dessus la page, sans la déplacer. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { appliquerMenu, ecrireMenu, lireMenu, menuSuivant } from '../src/menu-epure';

const memoire = () => {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    brut: (k: string) => m.get(k),
  };
};

describe('essai du menu épuré (refonte Verre)', () => {
  it('lit « complet » par défaut, « epure » une fois choisi, sous la clé suivi.verre.menu', () => {
    const s = memoire();
    expect(lireMenu(s)).toBe('complet');
    ecrireMenu('epure', s);
    expect(s.brut('suivi.verre.menu')).toBe('epure');
    expect(lireMenu(s)).toBe('epure');
    ecrireMenu('complet', s);
    expect(lireMenu(s)).toBe('complet');
  });
  it('une valeur inconnue vaut le menu complet', () => {
    for (const v of ['epuré', 'Epure', '', 'true', 'verre2']) {
      expect(lireMenu({ getItem: () => v }), v).toBe('complet');
    }
  });
  it('reste sur le menu complet si le stockage est bloqué', () => {
    const bloque = {
      getItem: () => {
        throw new Error('bloqué');
      },
      setItem: () => {
        throw new Error('bloqué');
      },
    };
    expect(lireMenu(bloque)).toBe('complet');
    expect(() => ecrireMenu('epure', bloque)).not.toThrow();
  });
  it('bascule entre les deux menus', () => {
    expect(menuSuivant('complet')).toBe('epure');
    expect(menuSuivant('epure')).toBe('complet');
  });
  it('pose et retire l’attribut data-menu-verre de <html>, sans toucher data-fenetres-verre ni data-fond', () => {
    const html = { dataset: { fenetresVerre: 'verre2', fond: 'bleu' } as DOMStringMap } as HTMLElement;
    appliquerMenu(html, 'epure');
    expect(html.dataset.menuVerre).toBe('epure');
    expect(html.dataset.fenetresVerre).toBe('verre2');
    expect(html.dataset.fond).toBe('bleu');
    appliquerMenu(html, 'complet');
    expect(html.dataset.menuVerre).toBeUndefined();
    expect(html.dataset.fenetresVerre).toBe('verre2');
    expect(html.dataset.fond).toBe('bleu');
  });
  it('bouton rond de l’en-tête, après la goutte et le bouton des fenêtres, réservé au style « Verre », sombre ou clair', () => {
    const layout = readFileSync(new URL('../src/components/Layout.tsx', import.meta.url), 'utf8');
    expect(layout).toContain('const [menu, basculerMenu] = useMenuEpure();');
    // Variante B : l'essai vaut en mode clair aussi (le mode sombre seul restait la condition de la variante A).
    expect(layout).toContain("const essaiMenu = me.appearance.style === 'verre';");
    expect(layout).toMatch(/\{essaiMenu && \(\s*<Tooltip[\s\S]*?className="theme-bascule menu-bascule"/);
    expect(layout).toContain('aria-label="Menu épuré (essai)"');
    expect(layout).toContain("aria-pressed={menu === 'epure'}");
    expect(layout).toContain("'Menu épuré (essai) · revenir au menu complet'");
    expect(layout).toContain("'Essayer le menu épuré'");
    expect(layout.indexOf('menu-bascule')).toBeGreaterThan(layout.indexOf('fenetres-bascule'));
    expect(layout.indexOf('fenetres-bascule')).toBeGreaterThan(layout.indexOf('fond-bascule'));
    // Le dernier bloc conditionnel qui précède le bouton du menu est celui de l'essai du menu, pas « essaiFond » (sombre).
    const bouton = layout.indexOf('menu-bascule');
    expect(layout.lastIndexOf('{essaiMenu && (', bouton)).toBeGreaterThan(layout.indexOf('fenetres-bascule'));
    expect(layout.lastIndexOf('{essaiFond && (', bouton)).toBeLessThan(layout.lastIndexOf('{essaiMenu && (', bouton));
    // Le repli des familles en quittant le menu suit la même condition, sur ordinateur seulement.
    expect(layout).toContain("const menuEpureActif = menu === 'epure' && essaiMenu && !!ordinateur;");
  });
});

/* Section de verre.css : chaque règle exige l'attribut de l'essai ; celles de la mise en page exigent l'ordinateur et la
   prise en charge de :has() ; aucune autre règle de la feuille ne lit l'attribut. */
const brut = readFileSync(new URL('../../../packages/ui/src/verre.css', import.meta.url), 'utf8');
const nuit = readFileSync(new URL('../../../packages/ui/src/verre-nuit.css', import.meta.url), 'utf8');
const TITRE = 'ESSAI : MENU ÉPURÉ';
const debut = brut.lastIndexOf('/* ====', brut.indexOf(TITRE));
const suivant = brut.indexOf('/* ====', brut.indexOf('==== */', brut.indexOf(TITRE)) + 1);
const fin = suivant < 0 ? brut.length : suivant;
const sansCommentaires = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '');
const section = sansCommentaires(brut.slice(debut, fin));
const ESSAI = "html[data-style='verre'][data-menu-verre='epure']";
const CLAIR = ":where([data-mantine-color-scheme='light'])";
const REPOS = '.shell-nav .nav-neon:not(:hover):not(:has(:focus-visible))';
const ORDINATEUR = '@media (min-width: 64em) @supports selector(:has(*))';
const FONDU = '@media (min-width: 64em) and (prefers-reduced-motion: no-preference) @supports selector(:has(*))';

interface Regle {
  prelude: string;
  corps: string;
  condition: string;
}
/** Règles de style, avec les conditions imbriquées qui les entourent (@media puis @supports), mises bout à bout. */
function regles(texte: string, condition = ''): Regle[] {
  const out: Regle[] = [];
  let i = 0;
  while (i < texte.length) {
    const ouvre = texte.indexOf('{', i);
    if (ouvre < 0) {
      expect(texte.slice(i).trim(), 'texte hors règle').toBe('');
      break;
    }
    let profondeur = 0,
      j = ouvre;
    for (; j < texte.length; j++) {
      if (texte[j] === '{') profondeur++;
      else if (texte[j] === '}' && --profondeur === 0) break;
    }
    const prelude = texte.slice(i, ouvre).trim().replace(/\s+/g, ' ');
    const corps = texte.slice(ouvre + 1, j);
    if (prelude.startsWith('@')) out.push(...regles(corps, condition ? `${condition} ${prelude}` : prelude));
    else out.push({ prelude, corps, condition });
    i = j + 1;
  }
  return out;
}
function selecteurs(prelude: string): string[] {
  const out: string[] = [];
  let profondeur = 0,
    d = 0;
  for (let k = 0; k < prelude.length; k++) {
    if (prelude[k] === '(') profondeur++;
    else if (prelude[k] === ')') profondeur--;
    else if (prelude[k] === ',' && profondeur === 0) {
      out.push(prelude.slice(d, k).trim());
      d = k + 1;
    }
  }
  out.push(prelude.slice(d).trim());
  return out.map((s) => s.replace(/\s+/g, ' ').replace(/\( /g, '(').replace(/ \)/g, ')').replace(/,\)/g, ')'));
}
const liste = regles(section);
const BOUTON = ".menu-bascule[aria-pressed='true']";
const estBouton = (r: Regle) => selecteurs(r.prelude).every((s) => s.endsWith(BOUTON));
const estJetons = (r: Regle) => selecteurs(r.prelude).every((s) => s === ESSAI || s === `${ESSAI}${CLAIR}`);
const miseEnPage = liste.filter((r) => !estBouton(r) && !estJetons(r));
const declaration = (r: Regle | undefined, propriete: string) =>
  new RegExp(`(^|[\\s;{])${propriete}:\\s*([^;]+);`).exec(r?.corps ?? '')?.[2]?.trim();

describe('verre.css, essai du menu épuré : sans effet tant que l’essai est désactivé', () => {
  it('la section existe, après celle de l’essai des fenêtres, et contient des règles', () => {
    expect(debut).toBeGreaterThan(brut.indexOf('ESSAI : FENÊTRES ET ICÔNES EN VERRE'));
    expect(liste.length).toBeGreaterThan(4);
    expect(brut.slice(debut, fin)).toContain('variante B');
  });

  it('chaque sélecteur exige l’attribut de l’essai ; la mise en page vise la coquille ou le menu latéral', () => {
    for (const r of liste)
      for (const s of selecteurs(r.prelude)) {
        expect(s.startsWith(ESSAI), s).toBe(true);
        if (estBouton(r) || estJetons(r)) continue;
        expect(
          s === `${ESSAI} .shell` ||
            s.startsWith(`${ESSAI} .shell-nav .nav-neon`) ||
            s.startsWith(`${ESSAI} .shell-nav .shell-nav-inner.nav-neon`),
          s,
        ).toBe(true);
      }
  });

  it('mode sombre comme mode clair : aucune règle n’est réservée au mode sombre', () => {
    expect(section).not.toContain(":not([data-mantine-color-scheme='light'])");
    // Le mode clair n'a que ses jetons et l'état du bouton, à spécificité basse (:where) : mêmes règles de mise en page.
    for (const r of miseEnPage) expect(r.prelude, r.prelude).not.toContain('data-mantine-color-scheme');
  });

  it('ordinateur seulement, et navigateur avec :has() : toute règle de mise en page est sous les deux conditions', () => {
    expect(miseEnPage.length).toBeGreaterThan(10);
    for (const r of miseEnPage) {
      expect([ORDINATEUR, FONDU], r.prelude).toContain(r.condition);
      expect(r.condition, r.prelude).not.toMatch(/max-width/);
    }
    for (const r of liste.filter((x) => estBouton(x) || estJetons(x))) expect(r.condition, r.prelude).toBe('');
  });

  it('aucune autre règle de la feuille ne lit l’attribut de l’essai', () => {
    expect(sansCommentaires(brut.slice(0, debut))).not.toContain('data-menu-verre');
    expect(sansCommentaires(brut.slice(fin))).not.toContain('data-menu-verre');
  });

  it('teinte « Nuit technique » : verre-nuit.css ne fait que redéfinir les jetons de l’essai, en sombre et en clair', () => {
    const regNuit = regles(sansCommentaires(nuit).replace(/@font-face\s*\{[^}]*\}/g, '')).filter((r) =>
      r.prelude.includes('data-menu-verre'),
    );
    expect(regNuit.map((r) => r.prelude)).toEqual([
      "html[data-style='verre'][data-teinte='nuit'][data-menu-verre='epure']:not([data-mantine-color-scheme='light'])",
      "html[data-style='verre'][data-teinte='nuit'][data-menu-verre='epure'][data-mantine-color-scheme='light']",
    ]);
    for (const r of regNuit)
      for (const j of ['--menu-epure-voile', '--menu-epure-ombre', '--menu-epure-point', '--menu-epure-point-anneau'])
        expect(declaration(r, j), `${r.prelude} ${j}`).toBeTruthy();
    for (const r of regNuit) expect(r.corps.replace(/--menu-epure-[a-z-]+:[^;]+;/g, '').trim(), r.prelude).toBe('');
  });
});

describe('verre.css, essai du menu épuré : rail fin au repos, menu complet par-dessus la page', () => {
  const auRepos = miseEnPage.filter((r) => r.condition === ORDINATEUR && r.prelude.includes(':not(:hover)'));
  const jetons = liste.find((r) => r.prelude === ESSAI);
  const rail = auRepos.find((r) => r.prelude === `${ESSAI} ${REPOS}`);
  const menuOuvert = miseEnPage.find((r) => r.prelude === `${ESSAI} .shell-nav .shell-nav-inner.nav-neon`);
  const colonne = miseEnPage.find((r) => r.prelude === `${ESSAI} .shell`);

  it('au repos seulement : chaque règle de repos exige le pointeur hors du menu et aucun focus clavier dedans', () => {
    expect(auRepos.length).toBeGreaterThan(8);
    for (const r of miseEnPage.filter((x) => x.prelude.includes(':not(:hover)')))
      for (const s of selecteurs(r.prelude)) expect(s.startsWith(`${ESSAI} ${REPOS}`), s).toBe(true);
  });

  it('rail de 76 px au repos (4,75 rem), marge de 16 px de part et d’autre des liens de 42 px', () => {
    expect(declaration(jetons, '--menu-epure-rail')).toBe('4.75rem');
    expect(declaration(rail, 'width')).toBe('var(--menu-epure-rail)');
    expect(declaration(rail, 'padding-inline')).toBe('1rem');
  });

  it('la page récupère la place : la colonne du menu se réduit au rail et à sa marge, quel que soit l’état du menu', () => {
    expect(colonne?.condition).toBe(ORDINATEUR);
    expect(declaration(colonne, 'grid-template-columns')).toBe(
      'calc(var(--menu-epure-marge) + var(--menu-epure-rail)) minmax(0, 1fr)',
    );
    // Marge du menu dans sa colonne : celle du style « Verre » sur ordinateur.
    expect(declaration(jetons, '--menu-epure-marge')).toBe('0.875rem');
    expect(brut.slice(0, debut)).toContain('margin: 0.875rem 0 0.875rem 0.875rem;');
    // Ni le survol ni le focus ne touchent la coquille : la page ne bouge pas à l'ouverture.
    for (const r of liste.filter((x) => /:hover|focus-visible/.test(x.prelude)))
      for (const s of selecteurs(r.prelude)) expect(s.startsWith(`${ESSAI} .shell-nav`), s).toBe(true);
    for (const r of liste.filter((x) => x !== colonne)) expect(r.corps, r.prelude).not.toMatch(/grid-template/);
  });

  it('menu ouvert : largeur habituelle, par-dessus la page et l’en-tête, sous les fenêtres modales', () => {
    expect(declaration(menuOuvert, 'width')).toBe('calc(var(--suivi-nav-l) - var(--menu-epure-marge))');
    const z = Number(declaration(menuOuvert, 'z-index'));
    expect(z).toBeGreaterThan(100); // en-tête collant (styles.css)
    expect(z).toBeLessThan(200); // fenêtres modales et tiroirs de Mantine
    expect(declaration(menuOuvert, 'overflow-x')).toBe('hidden');
    expect(declaration(menuOuvert, 'background-color')).toBe('var(--menu-epure-voile)');
    const ombre = miseEnPage.find(
      (r) => r.prelude === `${ESSAI} .shell-nav .nav-neon:is(:hover, :has(:focus-visible))`,
    );
    expect(declaration(ombre, 'box-shadow')).toBe('var(--verre-reflet), var(--menu-epure-ombre)');
    // Le menu reste dans le flux de sa colonne (collant, verre.css) : aucune règle ne le sort du flux de la page.
    for (const r of miseEnPage.filter((x) => !x.prelude.endsWith('::after')))
      expect(r.corps, r.prelude).not.toMatch(/position:\s*(fixed|absolute)/);
  });

  it('libellés effacés par l’opacité seule (nom accessible lu) ; aucun display dans la section', () => {
    const libelles = auRepos.find(
      (r) => r.prelude.includes('> .mantine-NavLink-body') && /opacity:\s*0;/.test(r.corps),
    );
    for (const c of [
      '.mantine-NavLink-root:not(.nav-destination) > .mantine-NavLink-body',
      '.nav-marque > span:not(.brand-mark)',
      '.nav-caption',
      '.nav-recherche__champ input',
      '.nav-recherche__touche',
      '.nav-footer > .nav-signature',
      '.nav-footer > .app-version',
    ])
      expect(libelles?.prelude).toContain(c);
    expect(libelles?.corps).not.toMatch(/visibility|display/);
    expect(section).not.toMatch(/(^|[\s;{])display:/);
  });

  it('au repos, destinations repliées sans place gardée ; elles reviennent avec le focus clavier', () => {
    const destinations = auRepos.find((r) => r.prelude.includes('.mantine-NavLink-children'));
    expect(destinations?.prelude).toBe(
      `${ESSAI} ${REPOS} .nav-famille + .mantine-NavLink-collapse > .mantine-NavLink-children`,
    );
    expect(declaration(destinations, 'max-block-size')).toBe('0');
    expect(declaration(destinations, 'visibility')).toBe('hidden');
  });

  it('zones cliquables de 40 px au moins dans le rail', () => {
    const admin = auRepos.find((r) => r.prelude.endsWith('.nav-administration .mantine-NavLink-root'));
    for (const p of ['width', 'min-width', 'height', 'min-height']) expect(declaration(admin, p), p).toBe('2.5rem');
    const theme = miseEnPage.find((r) => r.prelude.endsWith('.nav-footer .theme-bascule'));
    for (const p of ['width', 'min-width', 'height', 'min-height']) expect(declaration(theme, p), p).toBe('2.5rem');
    const champ = miseEnPage.find((r) => r.prelude === `${ESSAI} .shell-nav .nav-neon .nav-recherche__champ`);
    expect(declaration(champ, 'block-size')).toBe('2.5rem');
    // Liens du tableau de bord et des familles : 4,75 rem − 2 × 1 rem de marge − 2 px de bord = 42 px de large, 40 px
    // de haut (2,5 rem, verre.css).
    expect(brut.slice(0, debut)).toMatch(/\[data-identite='dashboard'\] \{\s*min-height: 2\.5rem;/);
  });

  it('au repos, une famille garde son alerte en point sur son icône (rouge si l’alerte est rouge)', () => {
    const points = miseEnPage.filter((r) => r.prelude.endsWith('> .mantine-NavLink-section::after'));
    expect(points.length).toBe(3);
    for (const r of points)
      expect(r.prelude).toContain('.mantine-NavLink-root:not(.nav-destination):has(.nav-pastille');
    const rouge = points.find((r) => r.prelude.includes(".nav-pastille[data-alerte='rouge']"));
    const commun = points.find((r) => r !== rouge && /content:/.test(r.corps));
    const repos = points.find((r) => r.prelude.includes(REPOS));
    expect(commun?.corps).toMatch(/position:\s*absolute;/);
    expect(declaration(commun, 'opacity')).toBe('0');
    expect(declaration(repos, 'opacity')).toBe('1');
    expect(rouge?.corps).toMatch(/background:\s*#ef4444;/);
  });

  it('fondu : 120 ms avant l’ouverture, 250 ms avant la fermeture, et rien si le mouvement est réduit', () => {
    const fondu = liste.filter((r) => /transition/.test(r.corps));
    expect(fondu.length).toBe(2);
    for (const r of fondu) expect(r.condition).toBe(FONDU);
    const entree = fondu.find((r) => !r.prelude.includes(':not(:hover)'));
    const sortie = fondu.find((r) => r.prelude.includes(REPOS));
    const delais = (r: Regle | undefined) =>
      (declaration(r, 'transition-delay') ?? '').split(/,\s*/).map((d) => parseInt(d, 10));
    expect(Math.min(...delais(entree))).toBe(120);
    expect(Math.min(...delais(sortie))).toBe(250);
    const proprietes = (declaration(entree, 'transition-property') ?? '').split(/,\s*/);
    expect(delais(entree).length).toBe(proprietes.length);
    expect(delais(sortie).length).toBe(proprietes.length);
    for (const p of ['width', 'opacity', 'visibility', 'max-block-size']) expect(proprietes).toContain(p);
    // Ouverture : les libellés (opacité) apparaissent après l'élargissement ; fermeture : ils s'effacent avant.
    const i = proprietes.indexOf('opacity'),
      w = proprietes.indexOf('width');
    expect(delais(entree)[i]).toBeGreaterThan(delais(entree)[w]!);
    expect(delais(sortie)[i]).toBeLessThan(delais(sortie)[w]!);
  });

  it('aucune taille de texte ni graisse redéfinie (lisibilité inchangée)', () => {
    expect(section).not.toMatch(/font-(size|weight)/);
  });
});
