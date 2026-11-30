/* Essai du menu épuré (« Menu épuré », variante A, décision du RSSI du 30/11/2026, branche refonte-verre) : choix propre au
   navigateur, bouton de l'en-tête après la goutte et le bouton des fenêtres, section de verre.css limitée au style
   « Verre », au mode sombre et à l'ordinateur. */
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
  it('bouton rond de l’en-tête, après la goutte et le bouton des fenêtres, réservé au style « Verre » en mode sombre', () => {
    const layout = readFileSync(new URL('../src/components/Layout.tsx', import.meta.url), 'utf8');
    expect(layout).toContain('const [menu, basculerMenu] = useMenuEpure();');
    expect(layout).toMatch(/\{essaiFond && \(\s*<Tooltip[\s\S]*?className="theme-bascule menu-bascule"/);
    expect(layout).toContain('aria-label="Menu épuré (essai)"');
    expect(layout).toContain("aria-pressed={menu === 'epure'}");
    expect(layout).toContain("'Menu épuré (essai) · revenir au menu complet'");
    expect(layout).toContain("'Essayer le menu épuré'");
    expect(layout.indexOf('menu-bascule')).toBeGreaterThan(layout.indexOf('fenetres-bascule'));
    expect(layout.indexOf('fenetres-bascule')).toBeGreaterThan(layout.indexOf('fond-bascule'));
    // Même condition que les deux autres essais : le dernier « essaiFond && » précède le bouton du menu.
    const bouton = layout.indexOf('menu-bascule');
    expect(layout.lastIndexOf('{essaiFond && (', bouton)).toBeGreaterThan(layout.indexOf('fenetres-bascule'));
  });
});

/* Section de verre.css : chaque règle exige l'attribut de l'essai, le mode sombre (sauf l'état du bouton) et
   l'ordinateur ; aucune autre règle de la feuille ne lit l'attribut. */
const brut = readFileSync(new URL('../../../packages/ui/src/verre.css', import.meta.url), 'utf8');
const TITRE = 'ESSAI : MENU ÉPURÉ';
const debut = brut.lastIndexOf('/* ====', brut.indexOf(TITRE));
const suivant = brut.indexOf('/* ====', brut.indexOf('==== */', brut.indexOf(TITRE)) + 1);
const fin = suivant < 0 ? brut.length : suivant;
const sansCommentaires = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '');
const section = sansCommentaires(brut.slice(debut, fin));
const ESSAI = "html[data-style='verre'][data-menu-verre='epure']";
const SOMBRE = ":not([data-mantine-color-scheme='light'])";
const REPOS = '.shell-nav .nav-neon:not(:hover):not(:has(:focus-visible))';

interface Regle {
  prelude: string;
  corps: string;
  condition: string;
}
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
    if (prelude.startsWith('@')) out.push(...regles(corps, prelude));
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
  return out.map((s) => s.replace(/\s+/g, ' ').replace(/\( /g, '(').replace(/ \)/g, ')'));
}
const liste = regles(section);
const BOUTON = ".menu-bascule[aria-pressed='true']";

describe('verre.css, essai du menu épuré : sans effet tant que l’essai est désactivé', () => {
  it('la section existe, après celle de l’essai des fenêtres, et contient des règles', () => {
    expect(debut).toBeGreaterThan(brut.indexOf('ESSAI : FENÊTRES ET ICÔNES EN VERRE'));
    expect(liste.length).toBeGreaterThan(4);
  });

  it('chaque sélecteur exige l’attribut de l’essai, le mode sombre et le menu latéral (sauf l’état du bouton)', () => {
    for (const r of liste)
      for (const s of selecteurs(r.prelude)) {
        expect(s.startsWith(ESSAI), s).toBe(true);
        if (s.endsWith(BOUTON)) continue;
        expect(s.startsWith(`${ESSAI}${SOMBRE} .shell-nav .nav-neon`), s).toBe(true);
      }
  });

  it('ordinateur seulement : toute règle du menu est dans une requête (min-width: 64em)', () => {
    for (const r of liste) {
      if (selecteurs(r.prelude).every((s) => s.endsWith(BOUTON))) continue;
      expect(r.condition.startsWith('@media (min-width: 64em)'), r.prelude).toBe(true);
      expect(r.condition, r.prelude).not.toMatch(/max-width/);
    }
  });

  it('aucune autre règle de la feuille ne lit l’attribut de l’essai', () => {
    expect(sansCommentaires(brut.slice(0, debut))).not.toContain('data-menu-verre');
    expect(sansCommentaires(brut.slice(fin))).not.toContain('data-menu-verre');
  });
});

describe('verre.css, essai du menu épuré : repos, survol et focus', () => {
  const auRepos = liste.filter((r) => r.condition === '@media (min-width: 64em)');

  it('au repos seulement : chaque règle de masquage exige le pointeur hors du menu et aucun focus clavier dedans', () => {
    expect(auRepos.length).toBeGreaterThan(0);
    for (const r of auRepos)
      for (const s of selecteurs(r.prelude)) expect(s.startsWith(`${ESSAI}${SOMBRE} ${REPOS}`), s).toBe(true);
  });

  it('la famille de la page garde son libellé et ses destinations ; libellés effacés par l’opacité (nom accessible lu)', () => {
    const libelles = auRepos.find((r) => r.prelude.includes('.mantine-NavLink-body'));
    expect(libelles?.prelude).toContain(
      '.mantine-NavLink-root:not(.nav-famille[data-active], .nav-destination) > .mantine-NavLink-body',
    );
    expect(libelles?.corps).toMatch(/opacity:\s*0;/);
    expect(libelles?.corps).not.toMatch(/visibility|display/);
    for (const c of ['.nav-caption', '.nav-recherche__champ input', '.nav-recherche__touche'])
      expect(libelles?.prelude).toContain(c);
    const destinations = auRepos.find((r) => r.prelude.includes('.mantine-NavLink-children'));
    expect(destinations?.prelude).toContain(
      '.nav-famille:not([data-active]) + .mantine-NavLink-collapse > .mantine-NavLink-children',
    );
    expect(destinations?.corps).toMatch(/visibility:\s*hidden;/);
  });

  it('le menu garde sa largeur : aucune règle ne touche largeur, marges, retraits ni affichage', () => {
    // Seul le point d'alerte posé sur l'icône (pseudo-élément ::after, hors du flux) a une taille propre.
    for (const r of liste.filter((x) => !x.prelude.endsWith('::after')))
      expect(r.corps, r.prelude).not.toMatch(
        /(^|[\s;])(width|min-width|max-width|inline-size|margin|padding|display):/,
      );
  });

  it('au repos, une famille effacée garde son alerte en point sur son icône (rouge si l’alerte est rouge)', () => {
    const points = liste.filter((r) => r.prelude.endsWith('> .mantine-NavLink-section::after'));
    expect(points.length).toBe(2);
    for (const r of points) {
      expect(r.prelude).toContain('.nav-neon:not(:hover):not(:has(:focus-visible))');
      expect(r.prelude).toContain(':not(.nav-famille[data-active], .nav-destination):has(.nav-pastille');
    }
    const rouge = points.find((r) => r.prelude.includes(".nav-pastille[data-alerte='rouge']"));
    const commun = points.find((r) => r !== rouge);
    expect(commun?.corps).toMatch(/position:\s*absolute;/);
    expect(rouge?.corps).toMatch(/background:\s*#ef4444;/);
  });

  it('fondu : 120 ms à l’apparition, 250 ms à la disparition, et rien si le mouvement est réduit', () => {
    const fondu = liste.filter((r) => /transition/.test(r.corps));
    expect(fondu.length).toBe(2);
    for (const r of fondu)
      expect(r.condition).toBe('@media (min-width: 64em) and (prefers-reduced-motion: no-preference)');
    const entree = fondu.find((r) => !r.prelude.includes(':not(:hover)'));
    const sortie = fondu.find((r) => r.prelude.includes(REPOS));
    expect(entree?.corps).toMatch(/transition-delay:\s*120ms;/);
    expect(entree?.corps).toMatch(/transition-property:\s*opacity, visibility/);
    expect(sortie?.corps).toMatch(/transition-delay:\s*250ms;/);
  });

  it('aucune taille de texte ni graisse redéfinie (lisibilité inchangée)', () => {
    expect(section).not.toMatch(/font-(size|weight)/);
  });
});
