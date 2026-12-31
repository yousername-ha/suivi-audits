/* Refonte visuelle de la page Tâches récurrentes (demande du RSSI du 15/12/2026) : la feuille verre-recurrences.css ne touche
   que la page (enveloppe .page-recurrences), la zone principale qui la contient et les fenêtres ou le volet ouverts depuis
   elle, sans px ni rem ; ses jetons de couleur tiennent les contrastes AA en sombre comme en clair (texte 4,5:1 ; traits et
   pictogrammes 3:1). Sur le modèle de verre-vulnerabilites-css.test.ts. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrast } from '../src/tokens.ts';

const brut = readFileSync(new URL('../src/verre-recurrences.css', import.meta.url), 'utf8');
const css = brut.replace(/\/\*[\s\S]*?\*\//g, '');
const PORTEE = "html[data-style='verre'][data-mantine-color-scheme";
const PAGE = '.page-recurrences:not(#_)';
const FENETRES = 'body:has(.page-recurrences:not(#_)) :is(.mantine-Modal-root, .mantine-Drawer-root)';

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
const regle = (motif: RegExp) => liste.find((r) => selecteurs(r.prelude).some((s) => motif.test(s)));

/** Jetons --rec-* d'un bloc de jetons (sombre : le premier, clair : celui en color-scheme='light'). */
function jetons(clair: boolean): Record<string, string> {
  const bloc = liste.find((r) => r.corps.includes('--rec-fond:') && r.prelude.includes("'light'") === clair);
  expect(bloc, clair ? 'bloc des jetons clairs' : 'bloc des jetons sombres').toBeDefined();
  const out: Record<string, string> = {};
  for (const m of bloc!.corps.matchAll(/--rec-([a-z0-9-]+)\s*:\s*(#[0-9a-f]{6})\s*;/gi)) out[m[1]!] = m[2]!;
  return out;
}

describe('verre-recurrences.css : portée limitée à la page Tâches récurrentes', () => {
  it('chaque sélecteur vise le style « Verre », puis la page, sa zone principale ou ses fenêtres', () => {
    expect(tous.length).toBeGreaterThan(100);
    for (const s of tous) {
      expect(s.startsWith(PORTEE), s).toBe(true);
      expect(s, s).toContain(PAGE);
    }
  });

  it('les fenêtres et le volet ne sont visés que s’ils sont ouverts depuis la page', () => {
    const fenetres = tous.filter((s) => /\.mantine-(Modal|Drawer)-root/.test(s));
    expect(fenetres.length).toBeGreaterThan(0);
    for (const s of fenetres) expect(s, s).toContain(FENETRES);
  });

  it('ni px ni rem, ni !important, ni url()', () => {
    expect(css).not.toMatch(/\d(px|rem)\b/);
    expect(css).not.toContain('!important');
    expect(css).not.toMatch(/url\(/);
  });

  it('les couleurs en dur ne sont que dans les deux blocs de jetons', () => {
    const hors = liste.filter((r) => !r.corps.includes('--rec-fond:'));
    for (const r of hors) expect(r.corps, r.prelude).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
  });

  it('les deux modes déclarent les mêmes jetons de couleur', () => {
    expect(Object.keys(jetons(true)).sort()).toEqual(Object.keys(jetons(false)).sort());
  });

  it('le mouvement réduit coupe les transitions de la page ; les couleurs forcées gardent les repères', () => {
    expect(brut).toMatch(/@media \(prefers-reduced-motion: reduce\)/);
    expect(brut).toMatch(/@media \(forced-colors: active\)/);
  });
});

describe('verre-recurrences.css : vocabulaire des références', () => {
  it('vues et échelles en onglets soulignés de cyan, focus clavier visible', () => {
    expect(regle(/\(\.liste-outils__vue-libellee, \.frise-segment\)\[aria-pressed='true'\]::after$/)?.corps).toMatch(
      /background:\s*var\(--rec-cyan\)/,
    );
    expect(regle(/\(\.liste-outils__vue-libellee, \.frise-segment\):focus-visible$/)?.corps).toMatch(
      /outline:\s*var\(--suivi-trait-focus\) solid var\(--rec-cyan\)/,
    );
  });

  it('planning : rangées alternées sans bordure, liseré rose des séries en retard, aujourd’hui en cyan fin', () => {
    const rang = regle(/\.timeline-occurrences__rang$/);
    expect(rang?.corps).toMatch(/border:\s*0/);
    expect(regle(/\.timeline-occurrences__rang:nth-child\(odd of \.timeline-occurrences__rang\)$/)).toBeDefined();
    expect(regle(/\.timeline-occurrences__rang\[data-retard\]$/)?.corps).toMatch(
      /box-shadow:\s*inset var\(--rec-trait-fort\) 0 0 var\(--rec-rose\)/,
    );
    expect(regle(/\.grc-timeline__aujourdhui$/)?.corps).toMatch(/stroke:\s*var\(--rec-cyan\)/);
  });

  it('indicateurs en un bandeau à filets verticaux, chiffre avant le libellé à l’écran', () => {
    expect(regle(/\.taches-tuile\.ris-tuile$/)?.corps).toMatch(/border-inline-start:\s*var\(--rec-trait\) solid/);
    expect(regle(/\.taches-tuile \.ris-tuile__valeur$/)?.corps).toMatch(/order:\s*1/);
    expect(regle(/\.taches-tuile \.ris-tuile__titre$/)?.corps).toMatch(/order:\s*2/);
  });

  it('repères fins : une teinte par sens (réalisée cyan, non réalisée et retard roses, attendue jaune)', () => {
    const teinte = (etat: string) => regle(new RegExp(`\\.frise-v--fine\\.frise-v--${etat}$`))?.corps ?? '';
    expect(teinte('ok')).toMatch(/--rec-c:\s*var\(--rec-cyan\)/);
    expect(teinte('ko')).toMatch(/--rec-c:\s*var\(--rec-rose\)/);
    expect(teinte('retard')).toMatch(/--rec-c:\s*var\(--rec-rose\)/);
    expect(teinte('attendu')).toMatch(/--rec-c:\s*var\(--rec-jaune\)/);
    expect(teinte('avenir')).toMatch(/--rec-c:\s*var\(--rec-gris-trait\)/);
  });
});

describe('verre-recurrences.css : contrastes AA des jetons', () => {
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
