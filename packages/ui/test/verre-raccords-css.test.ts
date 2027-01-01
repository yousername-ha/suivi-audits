/* Raccords des fractures visibles du style « Verre » (critique Impeccable, priorité P1 du RSSI, 08/12/2026) : sous-section
   « RACCORDS DES FRACTURES VISIBLES » de verre-lisibilite.css. Elle ne touche que le style « Verre » (chaque sélecteur
   commence par html[data-style='verre'][data-mantine-color-scheme]) ; jetons du verre seulement (aucune couleur codée en
   dur), ni !important, ni typographie ; elle redéfinit des variables plutôt que de reprendre les règles des autres feuilles.
   F2 : tuiles des versions sur la surface opaque du verre, texte contrasté (AA) en clair et en sombre. F3 : variables de
   l'îlot du module Vulnérabilités redéfinies sans bleu nuit, dalles en cartes du verre sans coins lumineux, liens d'action
   en gélules. F4 : lignes des tableaux d'une seule surface opaque, cellule figée comprise, sans flou propre, survol violet.
   F5 : zébrure, survol et filets des tableaux Mantine aux jetons du verre en sombre. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrast } from '../src/tokens.ts';

const brut = (f: string) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const sansCommentaires = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '');
const lire = (f: string) => sansCommentaires(brut(f));
const MARQUE = 'RACCORDS DES FRACTURES VISIBLES';
const feuille = brut('verre-lisibilite.css');
const debut = feuille.lastIndexOf('/*', feuille.indexOf(MARQUE));
const css = sansCommentaires(feuille.slice(debut));
const PORTEE = "html[data-style='verre'][data-mantine-color-scheme]";
const CLAIR = "html[data-style='verre'][data-mantine-color-scheme='light']";
const SOMBRE = `${PORTEE}:not([data-mantine-color-scheme='light'])`;
const ILOT = ".app-main:is([data-module='vulnerabilites'], [data-module='veille-reglementaire'])";

interface Regle {
  prelude: string;
  corps: string;
}
/** Règles de premier niveau d'un texte (accolades équilibrées), prélude aux blancs réduits. */
function regles(texte: string): Regle[] {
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
    out.push({ prelude: texte.slice(i, ouvre).trim().replace(/\s+/g, ' '), corps: texte.slice(ouvre + 1, j) });
    i = j + 1;
  }
  return out;
}
/** Sélecteurs d'une liste, séparés aux virgules de premier niveau (hors parenthèses). */
function selecteurs(prelude: string): string[] {
  const out: string[] = [];
  let profondeur = 0,
    depart = 0;
  for (let k = 0; k < prelude.length; k++) {
    if (prelude[k] === '(') profondeur++;
    else if (prelude[k] === ')') profondeur--;
    else if (prelude[k] === ',' && profondeur === 0) {
      out.push(prelude.slice(depart, k).trim());
      depart = k + 1;
    }
  }
  out.push(prelude.slice(depart).trim());
  return out;
}
const declarations = (bloc: string) =>
  bloc
    .split(';')
    .map((d) => d.trim())
    .filter((d) => d.includes(':'))
    .map((d) => [d.slice(0, d.indexOf(':')).trim(), d.slice(d.indexOf(':') + 1).trim()] as const);
const valeur = (bloc: string, propriete: string) => declarations(bloc).find(([p]) => p === propriete)?.[1] ?? '';
const liste = regles(css);
/** Règle de la sous-section dont le prélude vaut exactement `prelude`. */
const regle = (prelude: string) => {
  const r = liste.find((x) => x.prelude === prelude);
  expect(r, prelude).toBeDefined();
  return r!;
};

/** Jeton du verre défini dans verre.css pour un mode (dernier bloc de premier niveau de la portée qui le pose). */
function jetonVerre(nom: string, mode: 'dark' | 'light'): string {
  const portees = ["html[data-style='verre']", `html[data-style='verre'][data-mantine-color-scheme='${mode}']`];
  const v = regles(lire('verre.css'))
    .filter((r) => portees.includes(r.prelude))
    .map((r) => valeur(r.corps, nom))
    .filter(Boolean)
    .at(-1);
  expect(v, `${nom} (${mode})`).toBeDefined();
  return v!;
}

describe('raccords des fractures visibles : limités au style « Verre »', () => {
  it('sous-section en fin de verre-lisibilite.css, chargée après l’îlot des Vulnérabilités et app.css', () => {
    expect(debut).toBeGreaterThan(0);
    const main = readFileSync(new URL('../../../apps/web/src/main.tsx', import.meta.url), 'utf8');
    const feuilles = [...main.matchAll(/^import '(@suivi\/ui\/[^']+\.css|\.\/[^']+\.css)';/gm)].map((m) => m[1]);
    const rang = feuilles.indexOf('@suivi/ui/verre-lisibilite.css');
    expect(rang).toBeGreaterThan(feuilles.indexOf('@suivi/ui/neon-vulnerabilites.css'));
    expect(rang).toBeGreaterThan(feuilles.indexOf('./app.css'));
    expect(rang).toBeGreaterThan(feuilles.indexOf('@suivi/ui/verre.css'));
  });

  it('chaque sélecteur commence par la portée du style « Verre » ; ni @, ni !important, ni typographie', () => {
    expect(liste.length).toBeGreaterThanOrEqual(10);
    for (const r of liste) {
      expect(r.prelude.startsWith('@'), r.prelude).toBe(false);
      for (const s of selecteurs(r.prelude)) expect(s.startsWith(PORTEE) || s.startsWith(CLAIR), s).toBe(true);
      for (const [p] of declarations(r.corps))
        expect(/^(font|letter-spacing|text-transform|line-height)/.test(p), `${r.prelude} : ${p}`).toBe(false);
    }
    expect(css).not.toContain('!important');
  });

  it('jetons seulement : aucune couleur codée en dur', () => {
    const corps = liste.map((r) => r.corps).join('\n');
    expect(corps).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(corps).not.toMatch(/\b(rgba?|hsla?)\(/);
  });
});

describe('F2 : versions des mises à jour', () => {
  it('les variables du menu lues par les tuiles prennent la surface, le texte et le violet du verre', () => {
    const v = regle(`${PORTEE} .maj-versions`).corps;
    expect(valeur(v, '--menu-fond')).toBe('var(--verre-surface-opaque)');
    expect(valeur(v, '--menu-fond-haut')).toBe('var(--verre-surface-opaque)');
    expect(valeur(v, '--menu-survol')).toBe('var(--verre-surface-opaque)');
    expect(valeur(v, '--menu-texte')).toBe('var(--verre-texte)');
    expect(valeur(v, '--menu-secondaire')).toBe('var(--verre-secondaire-2)');
    expect(valeur(v, '--neon-cyan')).toBe('var(--verre-violet)');
    // Ce sont bien les variables des tuiles d'app.css (fond, texte, libellé, accent).
    const app = sansCommentaires(readFileSync(new URL('../../../apps/web/src/app.css', import.meta.url), 'utf8'));
    for (const m of ['background: var(--menu-fond);', 'color: var(--menu-texte);', 'color: var(--menu-secondaire);'])
      expect(app).toContain(m);
  });

  it('texte, libellé et accent lisibles sur la tuile (AA), en clair comme en sombre', () => {
    for (const mode of ['light', 'dark'] as const) {
      const fond = jetonVerre('--verre-surface-opaque', mode);
      expect(fond).toMatch(/^#[0-9a-f]{6}$/i);
      for (const t of ['--verre-texte', '--verre-secondaire-2', '--verre-violet'])
        expect(contrast(jetonVerre(t, mode), fond), `${t} (${mode})`).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('F3 : module Vulnérabilités aux surfaces du verre', () => {
  it('variables de l’îlot redéfinies sur la zone principale du module, sans bleu nuit', () => {
    const v = regle(`${PORTEE} ${ILOT}`).corps;
    const attendu: Record<string, string> = {
      '--vu-panneau': 'var(--verre-ligne-fond)',
      '--vu-fond': 'var(--verre-ligne-fond)',
      '--vu-accent': 'var(--verre-violet)',
      '--vu-violet': 'var(--verre-violet)',
      '--vu-ligne': 'var(--verre-bord-fort)',
      '--vu-encre': 'var(--verre-texte)',
      '--vu-doux': 'var(--verre-secondaire-2)',
      '--vu-ombre': 'transparent',
      '--carte-canevas': 'var(--verre-ligne-fond)',
      '--carte-boite': 'var(--verre-surface-opaque)',
      '--carte-texte': 'var(--verre-texte)',
      '--carte-secondaire': 'var(--verre-secondaire-2)',
    };
    for (const [nom, val] of Object.entries(attendu)) expect(valeur(v, nom), nom).toBe(val);
    // Mêmes variables que celles posées sur la zone principale par l'îlot, et reprises par le poste et le parc.
    const ilot = lire('neon-vulnerabilites.css');
    for (const nom of ['--vu-panneau', '--vu-fond', '--vu-accent', '--vu-violet', '--vu-ligne', '--vu-encre'])
      expect(ilot, nom).toContain(`${nom}:`);
    expect(lire('neon-commandement.css')).toContain('--pc-boite: var(--carte-boite);');
    expect(lire('neon-parc.css')).toContain('--parc-boite: var(--carte-boite);');
    expect(lire('neon-parc.css')).toContain('background: var(--carte-canevas);');
  });

  it('dalles et tableaux en cartes du verre, sans biseau ni coins lumineux', () => {
    const dalle = regle(`${PORTEE} ${ILOT} :is(.poste, .data-table):not(#_)`).corps;
    expect(valeur(dalle, 'border-radius')).toBe('var(--verre-rayon)');
    expect(valeur(dalle, 'background')).toBe('var(--verre-surface)');
    expect(valeur(dalle, 'border')).toBe('1px solid var(--verre-bord)');
    const coins = regle(`${PORTEE} ${ILOT} .poste:not(#_)::before, ${PORTEE} ${ILOT} .poste:not(#_)::after`);
    expect(valeur(coins.corps, 'content')).toBe('none');
  });

  it('liens d’action, lien du bandeau et lien de la veille réglementaire en gélules du verre', () => {
    const lien = liste.find((r) => r.prelude.includes('.vr-pied .va-lien') && !r.prelude.includes(':hover'));
    expect(lien).toBeDefined();
    expect(lien!.prelude).toContain(':is(a.mantine-Anchor-root, p a:not([class])):not(td a, .pc-tuile, .pc-tuile *)');
    expect(lien!.prelude).toContain('.pc-bandeau__lien.pc-bandeau__lien');
    expect(lien!.prelude.endsWith(':not(#_)')).toBe(true);
    expect(valeur(lien!.corps, 'border-radius')).toBe('999px');
    expect(valeur(lien!.corps, 'background')).toBe('var(--verre-gelule-fond)');
    expect(valeur(lien!.corps, 'border')).toBe('1px solid var(--verre-gelule-bord)');
  });
});

describe('F4 et F5 : tableaux', () => {
  it('lignes opaques d’une seule surface en sombre et en clair, survol teinté, cellule figée sans flou', () => {
    const opaques = {
      dark: [PORTEE, ['--verre-texte-fort', '--verre-surface-opaque']],
      light: [CLAIR, ['--verre-creux-fond', '--verre-surface-opaque']],
    } as const;
    for (const mode of ['dark', 'light'] as const) {
      const [portee, jetons] = opaques[mode];
      const r = regle(`${portee} .data-table`).corps;
      const fond = valeur(r, '--verre-ligne-fond');
      const survol = valeur(r, '--verre-ligne-survol');
      expect(fond).toMatch(/^color-mix\(in srgb, var\(--verre-[\w-]+\) [\d.]+%, var\(--verre-surface-opaque\)\)$/);
      expect(survol).toMatch(/^color-mix\(in srgb, var\(--verre-(violet|focus)\) [\d.]+%, var\(--verre-[\w-]+\)\)$/);
      expect(`${fond}${survol}`).not.toContain('transparent');
      // Mélange de jetons opaques dans ce mode : la cellule figée masque ce qui défile dessous.
      for (const t of jetons) {
        expect(`${fond}${survol}`, mode).toContain(`var(${t})`);
        expect(jetonVerre(t, mode), `${t} (${mode})`).toMatch(/^#[0-9a-f]{6}$/i);
      }
    }
    // Le mode clair passe après la portée commune (même poids), pour l'emporter.
    expect(liste.findIndex((r) => r.prelude === `${CLAIR} .data-table`)).toBeGreaterThan(
      liste.findIndex((r) => r.prelude === `${PORTEE} .data-table`),
    );
    const figee = regle(`${PORTEE} .data-table tbody td:first-child:not(#_)`).corps;
    expect(valeur(figee, 'backdrop-filter')).toBe('none');
    expect(valeur(figee, '-webkit-backdrop-filter')).toBe('none');
    // Les règles des lignes de verre.css lisent bien ces deux jetons, cellule figée et survol compris.
    const verre = lire('verre.css').replace(/\s+/g, ' ');
    expect(verre).toContain(
      "html[data-style='verre'] .data-table tbody .mantine-Table-td, html[data-style='verre'] .data-table tbody td:first-child { border-block: 1px solid var(--verre-ligne-trait); border-inline: 0; background: var(--verre-ligne-fond);",
    );
    expect(verre).toContain(
      "html[data-style='verre'] .data-table tbody tr:hover > td, html[data-style='verre'] .data-table tbody tr:hover > td:first-child { background: var(--verre-ligne-survol); }",
    );
  });

  it('tableaux Mantine en sombre seulement : zébrure, survol et filets aux jetons du verre', () => {
    const t = regle(`${SOMBRE} .mantine-Table-table`).corps;
    expect(valeur(t, '--table-striped-color')).toBe('var(--verre-ligne-fond)');
    expect(valeur(t, '--table-hover-color')).toBe('color-mix(in srgb, var(--verre-violet) 12%, transparent)');
    expect(valeur(t, '--table-border-color')).toBe('var(--verre-ligne-trait)');
    expect(liste.filter((r) => r.prelude.includes('.mantine-Table-table'))).toHaveLength(1);
  });
});
