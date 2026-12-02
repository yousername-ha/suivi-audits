/* Essai du style « Nuit technique » (décision du RSSI du 02/12/2026, branche refonte-verre) : la feuille verre-nuit.css ne
   touche jamais l'interface tant que l'essai n'est pas choisi. Chaque règle est limitée à
   html[data-style='verre'][data-teinte='nuit'] ; seules les @font-face des polices hébergées (Barlow Semi Condensed,
   JetBrains Mono) sont hors de cette portée. Aucun violet ne reste dans la feuille, aucun texte sous 13 px ; replis
   opaques comme verre.css. Sur le modèle de verre-css.test.ts. */
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const brut = readFileSync(new URL('../src/verre-nuit.css', import.meta.url), 'utf8');
const css = brut.replace(/\/\*[\s\S]*?\*\//g, '');
const PORTEE = "html[data-style='verre'][data-teinte='nuit']";

interface Regle {
  prelude: string;
  corps: string;
}
/** Règles de premier niveau d'une feuille (accolades équilibrées). */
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
    out.push({ prelude: texte.slice(i, ouvre).trim(), corps: texte.slice(ouvre + 1, j) });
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
/** Toutes les règles de style, y compris celles des blocs @media et @supports, avec leur condition. */
function toutes(texte: string, condition = ''): (Regle & { condition: string })[] {
  return regles(texte).flatMap((r) =>
    r.prelude.startsWith('@font-face')
      ? []
      : r.prelude.startsWith('@')
        ? toutes(r.corps, r.prelude)
        : [{ ...r, condition }],
  );
}
const blocs = (requete: string) =>
  regles(css)
    .filter((r) => r.prelude.startsWith(requete))
    .map((r) => r.corps)
    .join('\n');

describe('verre-nuit.css : limitée à l’essai « Nuit technique » du style « Verre »', () => {
  const liste = toutes(css);

  it('la feuille contient des règles (lecture réussie)', () => {
    expect(liste.length).toBeGreaterThan(40);
  });

  it("chaque sélecteur commence par html[data-style='verre'][data-teinte='nuit']", () => {
    const hors = liste.flatMap((r) =>
      selecteurs(r.prelude)
        .filter((s) => !s.startsWith(PORTEE))
        .map((s) => `${r.condition ? r.condition + ' → ' : ''}${s}`),
    );
    expect(hors).toEqual([]);
  });

  it('seules @font-face, @media et @supports sont permises (ni @keyframes, ni @import)', () => {
    const conditions = regles(css)
      .filter((r) => r.prelude.startsWith('@'))
      .map((r) => r.prelude.split(/[\s(]/)[0]);
    for (const c of conditions) expect(['@font-face', '@media', '@supports'], c).toContain(c);
    expect(css).not.toMatch(/@(import|keyframes|layer|property)\b/);
    expect(css).not.toMatch(/:root\b/);
  });

  it('les @font-face ne déclarent que les deux polices de l’essai, hébergées, en swap, avec leur licence', () => {
    const faces = regles(css).filter((r) => r.prelude === '@font-face');
    expect(faces).toHaveLength(10);
    const familles = new Set(faces.map((f) => /font-family:\s*'([^']+)'/.exec(f.corps)?.[1]));
    expect([...familles]).toEqual(['Barlow Semi Condensed', 'JetBrains Mono']);
    for (const f of faces) {
      expect(f.corps).toMatch(/font-display:\s*swap;/);
      expect(f.corps).toMatch(/unicode-range:/);
      const url = /src:\s*url\('\.\/fonts\/([^']+\.woff2)'\) format\('woff2'\);/.exec(f.corps)?.[1];
      expect(url, f.corps).toBeDefined();
      expect(existsSync(new URL(`../src/fonts/${url}`, import.meta.url)), url).toBe(true);
    }
    // Graisses : 600 et 700 pour les titres, 500 à 700 pour la chasse fixe ; aucune police fine.
    const graisses = faces.map((f) => /font-weight:\s*(\d+);/.exec(f.corps)?.[1]);
    expect(new Set(graisses)).toEqual(new Set(['500', '600', '700']));
    for (const licence of ['LICENSE-barlow-semi-condensed', 'LICENSE-jetbrains-mono'])
      expect(readFileSync(new URL(`../src/fonts/${licence}`, import.meta.url), 'utf8')).toContain(
        'SIL Open Font License, Version 1.1',
      );
    // Aucun chargement externe.
    expect(css).not.toMatch(/url\((['"])?(https?:)?\/\//);
  });
});

describe('verre-nuit.css : aucun violet, accent sarcelle', () => {
  it('aucune valeur violette ou indigo dans la feuille', () => {
    const violets = [
      /124,\s*58,\s*237/,
      /196,\s*181,\s*253/,
      /79,\s*70,\s*229/,
      /76,\s*29,\s*149/,
      /221,\s*214,\s*254/,
      /139,\s*92,\s*246/,
      /99,\s*102,\s*241/,
      /148,\s*170,\s*255/,
      /#(c4b5fd|7c3aed|4f46e5|8b5cf6|a78bfa|6d28d9|5b21b6|ddd6fe|ede9fe|a855f7|d946ef|c7d2fe|6366f1|818cf8|7930c5|984bd0|a461ff)\b/i,
    ];
    for (const v of violets) expect(css, String(v)).not.toMatch(v);
  });

  it('le violet du verre, la palette principale et la teinte violet de Mantine sont redéfinis', () => {
    const sombre = regles(css).find((r) => r.prelude.startsWith(`${PORTEE}:not([data-mantine-color-scheme='light']),`));
    const clair = regles(css).find((r) => r.prelude.startsWith(`${PORTEE}[data-mantine-color-scheme='light'],`));
    expect(sombre?.corps).toMatch(/--verre-violet:\s*#5eead4;/);
    expect(sombre?.corps).toMatch(/--verre-focus:\s*#5eead4;/);
    expect(sombre?.corps).toMatch(/--verre-fond-page:\s*#050d16;/);
    expect(clair?.corps).toMatch(/--verre-violet:\s*#0f766e;/);
    expect(clair?.corps).toMatch(/--verre-primaire:\s*linear-gradient\(180deg, #0f766e, #115e59\);/);
    // Teinte « violet » des catégories (cartes, seuils, parc, sources, tableau de bord) : cyan dans les deux modes.
    for (const mode of [sombre, clair])
      for (const v of [
        'carte-violet-accent',
        'carte-violet-doux',
        'carte-violet-trait',
        'tdb-violet-texte',
        'tdbv-f-violet',
      ])
        expect(mode?.corps, v).toMatch(new RegExp(`--${v}:\\s*(#[0-9a-f]{6}|var\\(--nuit-cyan\\));`));
    const commun = regles(css).find((r) => r.prelude === PORTEE)?.corps ?? '';
    for (let n = 0; n <= 9; n++) {
      expect(commun).toMatch(new RegExp(`--mantine-color-suivi-${n}:\\s*#[0-9a-f]{6};`));
      expect(commun).toMatch(new RegExp(`--mantine-color-violet-${n}:\\s*#[0-9a-f]{6};`));
    }
    expect(commun).toMatch(/--verre-rayon:\s*1rem;/);
    expect(commun).toMatch(/--nuit-rayon-commande:\s*0\.625rem;/);
  });

  it('les jetons valent aussi dans les fenêtres (l’emportent sur l’essai verre2)', () => {
    for (const mode of [":not([data-mantine-color-scheme='light'])", "[data-mantine-color-scheme='light']"]) {
      const r = regles(css).find((x) => x.prelude.startsWith(`${PORTEE}${mode},`));
      expect(selecteurs(r?.prelude ?? '')).toEqual([
        `${PORTEE}${mode}`,
        `${PORTEE}${mode} :is(.mantine-Modal-content, .mantine-Drawer-content:not(.nav-tiroir))`,
      ]);
    }
  });
});

describe('verre-nuit.css : lisibilité et replis', () => {
  it('aucune taille de texte sous 13 px', () => {
    const tailles = [...css.matchAll(/font-size:\s*([^;]+);/g)].map((m) => m[1]!.trim());
    expect(tailles.length).toBeGreaterThan(0);
    for (const t of tailles) {
      const rem = /^(\d*\.?\d+)rem$/.exec(t);
      const px = /^(\d*\.?\d+)px$/.exec(t);
      if (rem) expect(Number(rem[1]) * 16, t).toBeGreaterThanOrEqual(13);
      else if (px) expect(Number(px[1]), t).toBeGreaterThanOrEqual(13);
      else expect(t).toMatch(/^var\(--verre-texte-min\)$/);
    }
  });

  it('graisses de 500 à 700', () => {
    for (const m of css.matchAll(/font-weight:\s*(\d+);/g)) {
      expect(Number(m[1])).toBeGreaterThanOrEqual(500);
      expect(Number(m[1])).toBeLessThanOrEqual(700);
    }
  });

  it('transparence réduite et contraste renforcé : surfaces opaques, sans flou ni halos', () => {
    const repli = blocs('@media (prefers-reduced-transparency: reduce), (prefers-contrast: more)');
    for (const d of [
      '--verre-surface: var(--verre-surface-opaque);',
      '--verre-surface-flottante: var(--verre-surface-opaque);',
      '--verre-flou: none;',
      '--verre-flou-leger: none;',
      '--verre-halos: none;',
    ])
      expect(repli).toContain(d);
  });

  it('navigateur sans backdrop-filter : surfaces opaques', () => {
    const repli = blocs('@supports not');
    expect(repli).toContain('--verre-surface: var(--verre-surface-opaque);');
    expect(repli).toContain('--verre-surface-flottante: var(--verre-surface-opaque);');
  });

  it('contraste renforcé : bords et textes secondaires à la couleur du texte', () => {
    const repli = blocs('@media (prefers-contrast: more)');
    expect(repli).toContain('--verre-bord: currentColor;');
    expect(repli).toContain('--verre-secondaire: var(--verre-texte);');
  });

  it('exportée par la charte', () => {
    const pkg = readFileSync(new URL('../package.json', import.meta.url), 'utf8');
    expect(pkg).toContain('"./verre-nuit.css": "./src/verre-nuit.css"');
  });
});
