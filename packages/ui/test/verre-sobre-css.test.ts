/* Typographie sobre du style « Verre », modes clair et sombre (demandes du RSSI du 02/12/2026 : « la clarté avant tout, pas
   de texte gras inutile » ; « de la qualité plutôt que de la quantité »). La feuille verre-sobre.css ne touche jamais les
   autres styles : chaque règle est limitée à html[data-style='verre'][data-mantine-color-scheme] (les deux modes). Elle
   ne porte que de la typographie et la mise en page qui l'accompagne (ni couleur, ni fond, ni ombre) : graisses de 500 à
   700 (700 pour les seuls grands chiffres), 13 px au moins, capitales peu espacées. Les assertions de graisse viennent de
   verre-clair-css.test.ts (mode clair sobre, 02/12/2026), étendues au mode sombre. La teinte « Nuit technique » est
   retirée (décision du RSSI du 06/12/2026) : le test qui vérifiait ses règles vérifie désormais leur absence. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const lire = (f: string, dossier = '../src/') =>
  readFileSync(new URL(`${dossier}${f}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const css = lire('verre-sobre.css');
const PORTEE = "html[data-style='verre'][data-mantine-color-scheme]";
const NUIT = `${PORTEE}[data-teinte='nuit']`;

interface Regle {
  prelude: string;
  corps: string;
}
/** Règles de premier niveau d'une feuille (accolades équilibrées). Le prélude commence après le dernier « ; » (instructions
    @import, déclarations qui précèdent une règle imbriquée). */
function regles(texte: string, imbrique = false): Regle[] {
  const out: Regle[] = [];
  let i = 0;
  while (i < texte.length) {
    const ouvre = texte.indexOf('{', i);
    if (ouvre < 0) {
      if (!imbrique)
        expect(
          texte
            .slice(i)
            .replace(/@import [^;]+;/g, '')
            .trim(),
          'texte hors règle',
        ).toBe('');
      break;
    }
    let profondeur = 0,
      j = ouvre;
    for (; j < texte.length; j++) {
      if (texte[j] === '{') profondeur++;
      else if (texte[j] === '}' && --profondeur === 0) break;
    }
    const prelude = texte.slice(i, ouvre);
    out.push({ prelude: prelude.slice(prelude.lastIndexOf(';') + 1).trim(), corps: texte.slice(ouvre + 1, j) });
    i = j + 1;
  }
  return out;
}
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
  return out.map((s) => s.replace(/\s+/g, ' '));
}
/** Toutes les règles de style, y compris celles des blocs @media et @supports et les règles imbriquées (CSS natif :
    sélecteur parent, puis enfant ; « & » remplacé par le parent). */
function toutes(texte: string, imbrique = false): Regle[] {
  return regles(texte, imbrique).flatMap((r) => {
    if (/^@(font-face|keyframes|page)\b/.test(r.prelude)) return [];
    if (r.prelude.startsWith('@')) return toutes(r.corps, imbrique);
    if (!r.corps.includes('{')) return [r];
    const parent = selecteurs(r.prelude);
    const propres = r.corps.replace(/[^;{}]*\{[^{}]*\}/g, '');
    const enfants = toutes(r.corps, true).map((e) => ({
      prelude: parent
        .flatMap((p) =>
          selecteurs(e.prelude).map((s) =>
            s.includes('&') ? s.replace(/&/g, parent.length > 1 ? `:is(${p})` : p) : `${p} ${s}`,
          ),
        )
        .join(', '),
      corps: e.corps,
    }));
    return [{ prelude: r.prelude, corps: propres }, ...enfants];
  });
}
const liste = toutes(css);
/** Corps des règles dont la liste de sélecteurs (blancs normalisés) contient `morceau`. */
const corpsAvec = (morceau: string) =>
  liste
    .filter((r) => r.prelude.replace(/\s+/g, ' ').includes(morceau))
    .map((r) => r.corps)
    .join('\n');

describe('verre-sobre.css : style « Verre » seulement, dans ses deux modes', () => {
  it('la feuille contient des règles (lecture réussie)', () => {
    expect(liste.length).toBeGreaterThan(30);
  });

  it("chaque sélecteur commence par html[data-style='verre'][data-mantine-color-scheme], sans choisir de mode", () => {
    const hors = liste.flatMap((r) =>
      selecteurs(r.prelude).filter(
        (s) => !/^html\[data-style='verre'\]\[data-mantine-color-scheme\](\[data-onglets='barre'\])?( |$)/.test(s),
      ),
    );
    expect(hors).toEqual([]);
    expect(css).not.toMatch(/data-mantine-color-scheme='(light|dark)'/);
  });

  it('ni @font-face, ni @import, ni @keyframes, ni :root ; aucun !important', () => {
    expect(css).not.toMatch(/@(import|font-face|keyframes|layer|property)\b/);
    expect(css).not.toMatch(/:root\b/);
    expect(css).not.toContain('!important');
  });

  it('typographie seulement : ni couleur, ni fond, ni bordure, ni ombre, ni opacité', () => {
    for (const r of liste)
      expect(r.corps, r.prelude).not.toMatch(
        /(^|[;\s])(color|background(-\w+)?|border(-\w+)*|box-shadow|text-shadow|opacity|filter|backdrop-filter):/,
      );
  });

  it('plus aucune règle propre à la teinte « Nuit technique » (retirée le 06/12/2026)', () => {
    // Onglets de l'essai (police du texte en 500, onglet actif en 600) : règles retirées avec la teinte.
    const nuit = liste.flatMap((r) => selecteurs(r.prelude)).filter((s) => s.includes('data-teinte'));
    expect(nuit).toEqual([]);
    expect(css).not.toContain(NUIT);
    expect(css).not.toMatch(/Barlow|--nuit-/);
  });

  it('exportée par la charte', () => {
    const pkg = readFileSync(new URL('../package.json', import.meta.url), 'utf8');
    expect(pkg).toContain('"./verre-sobre.css": "./src/verre-sobre.css"');
  });
});

describe('verre-sobre.css : graisses sobres', () => {
  it('graisses de 500 à 700, et 700 pour les seuls grands chiffres', () => {
    const graisses = [...css.matchAll(/font-weight:\s*(\d+);/g)].map((m) => Number(m[1]));
    expect(graisses.length).toBeGreaterThan(20);
    for (const g of graisses) expect([500, 600, 700]).toContain(g);
    const lourdes = liste.filter((r) => /font-weight:\s*700;/.test(r.corps));
    expect(lourdes.length).toBeGreaterThan(0);
    const grandsChiffres =
      /(na-stats dd|na-compteur strong|neon-ring-centre|chiffre|valeur|nombre|pc-niveau__libelle|swot-sector-letter)/;
    for (const r of lourdes) for (const s of selecteurs(r.prelude)) expect(s, s).toMatch(grandsChiffres);
    expect(corpsAvec('.tdb .tdb-dalle.tdb-bandeau .na-stats dd')).toMatch(/font-weight:\s*700;/);
    expect(corpsAvec('.vu-niveau .pc-niveau__libelle')).toMatch(/font-weight:\s*700;/);
  });

  it('texte courant en 500 : corps de page, texte Mantine ; mots en relief en 600', () => {
    const racine = liste.find((r) => r.prelude === PORTEE)?.corps ?? '';
    expect(racine).toMatch(/--mantine-font-weight-regular:\s*500;/);
    expect(racine).toMatch(/--mantine-font-weight-bold:\s*600;/);
    expect(corpsAvec(`${PORTEE} body`)).toMatch(/font-weight:\s*500;/);
    expect(corpsAvec(`${PORTEE} :is(strong, b)`)).toMatch(/font-weight:\s*600;/);
  });

  it('titres de page et de dalle en 600', () => {
    expect(corpsAvec('.mantine-Modal-title, .mantine-Drawer-title, .mantine-Alert-title')).toMatch(
      /font-weight:\s*600;/,
    );
    expect(corpsAvec('.tdb .tdb-dalle-titre')).toMatch(/font-weight:\s*600;/);
    expect(corpsAvec('.liste-outils__titre')).toMatch(/font-weight:\s*600;/);
  });

  it('commandes, libellés de champs, puces et menu en 500 ; élément actif en 600', () => {
    expect(corpsAvec(':is( .mantine-Button-root,')).toMatch(/font-weight:\s*500;/);
    expect(corpsAvec(':is( .mantine-InputWrapper-label,')).toMatch(/font-weight:\s*500;/);
    expect(corpsAvec(':is( .mantine-Badge-root,')).toMatch(/font-weight:\s*500;/);
    expect(corpsAvec('.nav-neon .mantine-NavLink-label,')).toMatch(/font-weight:\s*500;/);
    expect(corpsAvec(".mantine-Button-root[data-variant='filled']")).toMatch(/font-weight:\s*600;/);
    expect(corpsAvec('.nav-neon .nav-destination[data-active] .mantine-NavLink-label')).toMatch(/font-weight:\s*600;/);
  });

  it('en-têtes de colonnes : 600, sans capitales espacées', () => {
    const th = corpsAvec('.data-table :is(thead th, thead th:first-child, .mantine-Table-th)');
    expect(th).toMatch(/font-weight:\s*600;/);
    expect(th).toMatch(/text-transform:\s*none;/);
    expect(th).toMatch(/letter-spacing:\s*normal;/);
  });

  it('surtitres en capitales : 600, peu espacés (0,08 em au plus)', () => {
    const espacements = [...css.matchAll(/letter-spacing:\s*([\d.]+)em;/g)].map((m) => Number(m[1]));
    expect(espacements.length).toBeGreaterThan(0);
    for (const e of espacements) expect(e).toBeLessThanOrEqual(0.08);
    expect(corpsAvec('.pc-etiquette')).toMatch(/font-weight:\s*600;/);
    expect(corpsAvec('.nav-caption')).toMatch(/letter-spacing:\s*0\.06em;/);
  });

  it('graisses hors échelle des feuilles communes (400, 450, 520 à 680, 750, 800) : toutes ramenées à l’échelle', () => {
    const communes = [
      'styles.css',
      'lignes-fiches.css',
      ...[
        'analytics',
        'assistant',
        'bibliotheque',
        'commandement',
        'dda',
        'densite',
        'ergonomie',
        'fenetres',
        'fiche',
        'fiches-pages',
        'fiches-sobres',
        'fournisseurs',
        'harmonisation',
        'menu',
        'objectifs',
        'parc',
        'parties',
        'perimetres',
        'pestel',
        'processus',
        'recherche',
        'surface',
        'swot',
        'taches',
        'tendances',
        'veille',
        'verre',
        'vulnerabilites',
      ].map((n) => `neon-${n}.css`),
    ];
    const surcharges = new Map<string, number>();
    for (const r of liste) {
      const g = /font-weight:\s*(\d+);/.exec(r.corps)?.[1];
      if (g) for (const s of selecteurs(r.prelude)) surcharges.set(s, Number(g));
    }
    const prefixe = (s: string) => (s.startsWith('html') ? PORTEE + s.slice(4) : `${PORTEE} ${s}`);
    const manquants: string[] = [];
    let vus = 0;
    const releve = (feuille: string, texte: string) => {
      for (const r of toutes(texte))
        for (const m of r.corps.matchAll(/font-weight:\s*(\d+)\s*;/g)) {
          if ([500, 600, 700].includes(Number(m[1]))) continue;
          for (const s of selecteurs(r.prelude)) {
            vus++;
            if (!surcharges.has(prefixe(s))) manquants.push(`${feuille} ${m[1]} ${s}`);
          }
        }
    };
    for (const f of communes) releve(f, lire(f));
    releve('app.css', lire('app.css', '../../../apps/web/src/'));
    expect(vus).toBeGreaterThan(150);
    expect(manquants).toEqual([]);
  });

  it('graisses posées par classe dans les composants (texte-*) : 500 ou 600', () => {
    expect(corpsAvec(`${PORTEE} .texte-fort:not(#_)`)).toMatch(/font-weight:\s*500;/);
    expect(corpsAvec(`${PORTEE} .texte-titre:not(#_)`)).toMatch(/font-weight:\s*600;/);
    expect(corpsAvec(`${PORTEE} .texte-appuye:not(#_)`)).toMatch(/font-weight:\s*600;/);
  });
});

describe('verre-sobre.css : tailles', () => {
  it('aucune taille de texte sous 13 px', () => {
    const tailles = [...css.matchAll(/font-size:\s*([^;]+);/g)].map((m) => m[1]!.trim());
    expect(tailles.length).toBeGreaterThan(0);
    for (const t of tailles) expect(t).toMatch(/^var\(--(verre-texte-min|mantine-font-size-sm)\)$/);
  });

  it('pastille des rappels lisible : 13 px', () => {
    expect(corpsAvec(`${PORTEE} .cloche-rappels__nombre`)).toMatch(/font-size:\s*var\(--verre-texte-min\);/);
  });

  it('vues denses relevées à 13 px : processus, DDA, filtres des indicateurs', () => {
    for (const s of ['.pr-counts', '.dda-filters button', '.objectifs-filtres-rapides'])
      expect(corpsAvec(s), s).toMatch(/font-size:\s*var\(--verre-texte-min\);/);
  });
});
