/* Gouvernance et plateforme du style « Verre » (critique Verre du 11/12/2026, lot R2) : la feuille verre-gouvernance.css ne
   touche que le style « Verre » (chaque sélecteur commence par html[data-style='verre'][data-mantine-color-scheme]), sans
   px ni rem, et porte les correctifs F53 (déclaration d'applicabilité à plat), F60 (pastilles de classification en
   sombre), F66 (parcours ISO en clair), F73 (plateforme en sections), F100 (bibliothèque), F102 (zéros neutres) et F106
   (choix du mode d'export). Sur le modèle de verre-lisibilite-css.test.ts. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const brut = (f: string) => readFileSync(new URL(f, import.meta.url), 'utf8');
const css = brut('../src/verre-gouvernance.css').replace(/\/\*[\s\S]*?\*\//g, '');
const PORTEE = "html[data-style='verre'][data-mantine-color-scheme";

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
const corpsDe = (morceau: string) =>
  liste
    .filter((r) => selecteurs(r.prelude).some((s) => s.includes(morceau)))
    .map((r) => r.corps)
    .join('\n');

describe('verre-gouvernance.css : limitée au style « Verre »', () => {
  it('chaque sélecteur commence par la portée du style « Verre » ; ni :root, ni !important, ni @import', () => {
    expect(liste.length).toBeGreaterThan(30);
    for (const s of tous) expect(s.startsWith(PORTEE), s).toBe(true);
    expect(css).not.toMatch(/:root\b/);
    expect(css).not.toContain('!important');
    expect(css).not.toContain('@import');
    expect(css).not.toContain('data-teinte');
  });

  it('ni px ni rem : jetons de la charte, em et mots clés', () => {
    expect(css).not.toMatch(/\d(px|rem)\b/);
  });

  it('exportée par la charte et chargée avant la lisibilité et la typographie', () => {
    const pkg = JSON.parse(brut('../package.json')) as { exports: Record<string, string> };
    expect(pkg.exports['./verre-gouvernance.css']).toBe('./src/verre-gouvernance.css');
    const main = brut('../../../apps/web/src/main.tsx');
    const feuilles = [...main.matchAll(/^import '@suivi\/ui\/([\w-]+\.css)';/gm)].map((m) => m[1]);
    expect(feuilles.slice(-4)).toEqual([
      'verre-gouvernance.css',
      'verre-lisibilite.css',
      'verre-bureau.css',
      'verre-typo.css',
    ]);
  });
});

describe('correctifs du lot R2', () => {
  it('F53 : déclaration d’applicabilité en tableau à plat, choix lus comme du texte', () => {
    expect(corpsDe('.dda-register .dda-table:not(#_)')).toContain('display: table;');
    expect(corpsDe('.dda-choix .mantine-Select-input')).toMatch(/background: transparent;/);
    expect(corpsDe('.dda-choix .mantine-Select-input')).toMatch(/border-color: transparent;|border: 0;/);
  });

  it('F60 : pastilles de classification teintées en sombre seulement', () => {
    const sel = tous.filter((s) => s.includes('.perimetre-classes'));
    expect(sel.length).toBeGreaterThanOrEqual(4);
    for (const s of sel) expect(s).toContain("[data-mantine-color-scheme='dark']");
    for (const cle of ['majeure', 'mineure', 'point_sensible', 'non_classe'])
      expect(
        sel.some((s) => s.includes(`[data-classe='${cle}']`)),
        cle,
      ).toBe(true);
  });

  it('F66 : parcours ISO en clair sans toile nuit, libellés détourés de la couleur de la toile', () => {
    const sel = tous.filter((s) => s.includes('.parcours-arbre'));
    expect(sel.length).toBeGreaterThan(5);
    for (const s of sel) expect(s).toContain("[data-mantine-color-scheme='light']");
    expect(css).toMatch(/paint-order: stroke/);
    expect(css).toContain('var(--verre-surface-opaque)');
  });

  it('F73 : sections titrées de la plateforme', () => {
    expect(tous.some((s) => s.includes('.cartes-admin-section'))).toBe(true);
  });

  it('F100 : dalles d’une seule teinte, sans triangle natif des listes repliables', () => {
    expect(corpsDe('.bb-record[data-tone]')).toContain('--bs-tone: var(--bb-blue);');
    expect(corpsDe('.bb-import-tools > summary:not(#_)')).toContain('list-style: none;');
    expect(corpsDe('summary::-webkit-details-marker')).toContain('display: none;');
  });

  it('F102 : chiffres nuls des tuiles en teinte neutre', () => {
    expect(corpsDe('.ris-tuile[data-nul]')).toContain('--tuile-teinte: var(--verre-secondaire);');
  });

  it('F106 : bandeau Classique / Pro en boutons à état, mode retenu marqué autrement que par la couleur', () => {
    expect(corpsDe("button.expv-mode[aria-pressed='true']")).toContain('font-weight: 700;');
    expect(corpsDe('button.expv-mode:focus-visible')).toContain('outline: medium solid var(--verre-focus);');
  });
});
