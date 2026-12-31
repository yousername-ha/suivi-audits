/* Refonte visuelle du module Vulnérabilités (demande du RSSI du 15/12/2026) : la feuille verre-vulnerabilites.css ne touche
   que la zone principale du module et les fenêtres ouvertes depuis elle, sans px ni rem, et ses jetons de couleur tiennent
   les contrastes AA en sombre comme en clair (texte 4,5:1 ; traits et pictogrammes 3:1). Sur le modèle de
   verre-gouvernance-css.test.ts. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrast } from '../src/tokens.ts';

const brut = readFileSync(new URL('../src/verre-vulnerabilites.css', import.meta.url), 'utf8');
const css = brut.replace(/\/\*[\s\S]*?\*\//g, '');
const PORTEE = "html[data-style='verre'][data-mantine-color-scheme";
const MODULE = ".app-main[data-module='vulnerabilites']";
const FENETRES = "body:has(.app-main[data-module='vulnerabilites']:not(#_)) .mantine-Modal-root";

interface Regle {
  prelude: string;
  corps: string;
}
/** Règles d'une feuille, @media ouvertes (accolades équilibrées). */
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
/** Sélecteurs d'une liste, séparés aux virgules de premier niveau (hors parenthèses). */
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

/** Jetons --vx-* d'un bloc de jetons (sombre : le premier, clair : celui en color-scheme='light'). */
function jetons(clair: boolean): Record<string, string> {
  const bloc = liste.find((r) => r.corps.includes('--vx-fond') && r.prelude.includes("'light'") === clair);
  expect(bloc, clair ? 'bloc des jetons clairs' : 'bloc des jetons sombres').toBeDefined();
  const out: Record<string, string> = {};
  for (const m of bloc!.corps.matchAll(/--vx-([a-z0-9-]+)\s*:\s*(#[0-9a-f]{6})\s*;/gi)) out[m[1]!] = m[2]!;
  return out;
}

describe('verre-vulnerabilites.css : portée limitée au module', () => {
  it('chaque sélecteur vise le style « Verre », puis la zone du module ou ses fenêtres', () => {
    expect(tous.length).toBeGreaterThan(100);
    for (const s of tous) {
      expect(s.startsWith(PORTEE), s).toBe(true);
      expect(s, s).toContain(`${MODULE}:not(#_)`);
    }
  });

  it('les fenêtres ne sont visées que si elles sont ouvertes depuis le module', () => {
    const modales = tous.filter((s) => s.includes('.mantine-Modal-root'));
    expect(modales.length).toBeGreaterThan(0);
    for (const s of modales) expect(s, s).toContain(FENETRES);
  });

  it('ni px ni rem, ni !important, ni url()', () => {
    expect(css).not.toMatch(/\d(px|rem)\b/);
    expect(css).not.toContain('!important');
    expect(css).not.toMatch(/url\(/);
  });

  it('les couleurs en dur ne sont que dans les deux blocs de jetons', () => {
    const hors = liste.filter((r) => !r.corps.includes('--vx-fond'));
    for (const r of hors) expect(r.corps, r.prelude).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
  });

  it('les deux modes déclarent les mêmes jetons de couleur', () => {
    expect(Object.keys(jetons(true)).sort()).toEqual(Object.keys(jetons(false)).sort());
  });

  it('le mouvement réduit coupe les transitions du module', () => {
    expect(brut).toMatch(/@media \(prefers-reduced-motion: reduce\)/);
  });

  it('le groupe d’onglets caché est retiré de l’affichage et le focus clavier reste visible', () => {
    const masque = liste.find((r) => selecteurs(r.prelude).some((s) => s.endsWith('.onglets-groupe[hidden]')));
    expect(masque?.corps).toMatch(/display:\s*none/);
    const focus = liste.find((r) =>
      selecteurs(r.prelude).some((s) => /:is\(\.onglets-niveaux__groupe, [^)]*\):focus-visible$/.test(s)),
    );
    expect(focus?.corps).toMatch(/outline:\s*var\(--suivi-trait-focus\) solid var\(--vx-cyan\)/);
  });
});

describe('verre-vulnerabilites.css : contrastes AA des jetons', () => {
  const FONDS = ['fond', 'panneau', 'rangee', 'rangee-2', 'survol', 'rose-pale'];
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
  }
});
