/* Registre en fenêtre des pages Plan d'actions et Tâches récurrentes (demande du RSSI du 16/12/2026) : la feuille
   verre-registre.css ne touche que la fenêtre (classe « registre-verre » posée sur sa racine), sans enveloppe de page, sans
   px ni rem ; ses jetons de couleur tiennent les contrastes AA en sombre comme en clair (texte 4,5:1 ; traits 3:1). Sur le
   modèle de verre-recurrences-css.test.ts. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrast } from '../src/tokens.ts';

const brut = readFileSync(new URL('../src/verre-registre.css', import.meta.url), 'utf8');
const css = brut.replace(/\/\*[\s\S]*?\*\//g, '');
const PORTEE = "html[data-style='verre'][data-mantine-color-scheme";
const FENETRE = '.registre-verre:not(#_):not(#_)';

interface Regle {
  prelude: string;
  corps: string;
}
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
    const prelude = texte.slice(i, ouvre).trim();
    const corps = texte.slice(ouvre + 1, j);
    if (prelude.startsWith('@media')) out.push(...regles(corps));
    else out.push({ prelude, corps });
    i = j + 1;
  }
  return out;
}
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
  return out.map((s) => s.replace(/\s+/g, ' '));
}
const liste = regles(css);
const tous = liste.flatMap((r) => selecteurs(r.prelude));
const regle = (motif: RegExp) => liste.find((r) => selecteurs(r.prelude).some((s) => motif.test(s)));

function jetons(clair: boolean): Record<string, string> {
  const bloc = liste.find((r) => r.corps.includes('--reg-fond:') && r.prelude.includes("'light'") === clair);
  expect(bloc, clair ? 'bloc des jetons clairs' : 'bloc des jetons sombres').toBeDefined();
  const out: Record<string, string> = {};
  for (const m of bloc!.corps.matchAll(/--reg-([a-z0-9-]+)\s*:\s*(#[0-9a-f]{6})\s*;/gi)) out[m[1]!] = m[2]!;
  return out;
}

describe('verre-registre.css : portée limitée à la fenêtre du registre', () => {
  it('chaque sélecteur vise le style « Verre », puis la fenêtre elle-même', () => {
    expect(tous.length).toBeGreaterThan(50);
    for (const s of tous) {
      expect(s.startsWith(PORTEE), s).toBe(true);
      expect(s, s).toContain(' ' + FENETRE);
    }
  });

  it('aucune enveloppe de page ni fenêtre étrangère : le rendu est le même sur les deux pages', () => {
    expect(css).not.toContain('page-recurrences');
    expect(css).not.toContain(':has(');
    expect(css).not.toMatch(/\.app-main/);
    expect(css).not.toMatch(/\.mantine-(Modal|Drawer)-root/);
  });

  it('ni px ni rem, ni !important, ni url()', () => {
    expect(css).not.toMatch(/\d(px|rem)\b/);
    expect(css).not.toContain('!important');
    expect(css).not.toMatch(/url\(/);
  });

  it('les couleurs en dur ne sont que dans les deux blocs de jetons', () => {
    const hors = liste.filter((r) => !r.corps.includes('--reg-fond:'));
    for (const r of hors) expect(r.corps, r.prelude).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
  });

  it('les deux modes déclarent les mêmes jetons de couleur', () => {
    expect(Object.keys(jetons(true)).sort()).toEqual(Object.keys(jetons(false)).sort());
  });

  it('le mouvement réduit coupe les transitions ; les couleurs forcées gardent les repères', () => {
    expect(brut).toMatch(/@media \(prefers-reduced-motion: reduce\)/);
    expect(brut).toMatch(/@media \(forced-colors: active\)/);
  });
});

describe('verre-registre.css : vocabulaire du registre', () => {
  it('fenêtre à hauteur stable, corps défilant, en-tête de tableau collant', () => {
    expect(regle(/\.registre-verre__fenetre$/)?.corps).toMatch(/block-size:\s*calc\(100dvh/);
    expect(regle(/\.registre-verre__defilement$/)?.corps).toMatch(/overflow:\s*auto/);
    const th = regle(/\.registre-verre__table thead th$/)?.corps ?? '';
    expect(th).toMatch(/position:\s*sticky/);
    expect(th).toMatch(/background:\s*var\(--reg-panneau\)/);
  });

  it('rangées alternées sans bordure, liseré rose des lignes en retard', () => {
    expect(regle(/\.registre-verre__table tbody td$/)?.corps).toMatch(/border:\s*0/);
    expect(regle(/\.registre-verre__table tbody tr:nth-child\(even\)$/)?.corps).toMatch(/var\(--reg-rangee-2\)/);
    expect(regle(/tbody tr\[data-retard\] > td:first-child$/)?.corps).toMatch(
      /box-shadow:\s*inset var\(--reg-trait-fort\) 0 0 var\(--reg-rose\)/,
    );
  });

  it('onglets soulignés de cyan, focus clavier visible', () => {
    expect(regle(/\.registre-verre__onglet\[aria-pressed='true'\]::after$/)?.corps).toMatch(
      /background:\s*var\(--reg-cyan\)/,
    );
    expect(regle(/\.registre-verre__onglet:focus-visible$/)?.corps).toMatch(
      /outline:\s*var\(--suivi-trait-focus\) solid var\(--reg-cyan\)/,
    );
    expect(regle(/\.registre-verre__tri:focus-visible$/)?.corps).toMatch(/outline:/);
    expect(regle(/\.registre-verre__table tbody tr:focus-visible$/)?.corps).toMatch(/outline:/);
  });

  it('pastilles contournées : la teinte double le texte (retard rose, attendu jaune)', () => {
    expect(regle(/:is\(\.reg-pastille, \.tache-etat, \.tache-resultat\)$/)?.corps).toMatch(
      /border:\s*var\(--reg-trait\) solid var\(--reg-c, var\(--reg-gris-trait\)\)/,
    );
    expect(regle(/\.reg-pastille\[data-etat='retard'\]/)?.corps).toMatch(/--reg-c:\s*var\(--reg-rose\)/);
    expect(regle(/\.reg-pastille\[data-etat='attendu'\]/)?.corps).toMatch(/--reg-c:\s*var\(--reg-jaune\)/);
  });
});

describe('verre-registre.css : contrastes AA des jetons', () => {
  const FONDS = ['fond', 'panneau', 'rangee', 'rangee-2', 'survol'];
  const TEXTES = ['texte', 'gris', 'cyan', 'rose', 'jaune', 'bleu'];
  for (const clair of [false, true]) {
    const mode = clair ? 'clair' : 'sombre';
    const t = jetons(clair);
    it.each(TEXTES.flatMap((x) => FONDS.map((f) => [x, f])))(`${mode} : texte %s sur %s ≥ 4,5`, (x, f) => {
      expect(contrast(t[x]!, t[f]!)).toBeGreaterThanOrEqual(4.5);
    });
    it.each(FONDS.map((f) => [f]))(`${mode} : trait gris sur %s ≥ 3`, (f) => {
      expect(contrast(t['gris-trait']!, t[f]!)).toBeGreaterThanOrEqual(3);
    });
    it(`${mode} : texte du bouton d'ajout sur cyan ≥ 4,5`, () => {
      expect(contrast(t['sur-cyan']!, t.cyan!)).toBeGreaterThanOrEqual(4.5);
    });
  }
});
