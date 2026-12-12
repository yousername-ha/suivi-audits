/* Teinte « Nuit technique » retirée (décision du RSSI du 06/12/2026 : seule la teinte « Verre violet » est gardée, en
   clair et en sombre). La feuille verre-nuit.css, sa police Barlow Semi Condensed (et les graisses 600 et 700 de JetBrains Mono), ses jetons
   --nuit-* et toutes les règles [data-teinte='nuit'] des autres feuilles sont retirés. Ces tests, qui vérifiaient
   l'essai, vérifient désormais son absence dans le CSS livré (charte et interface) et que Verre violet garde ses jetons. */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const UI = new URL('../src/', import.meta.url);
const WEB = new URL('../../../apps/web/src/', import.meta.url);
const sansCommentaires = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '');
/** Feuilles livrées (charte et interface), sans commentaires. */
const feuilles = [UI, WEB].flatMap((d) =>
  readdirSync(d)
    .filter((f) => f.endsWith('.css'))
    .map((f) => ({ nom: f, css: sansCommentaires(readFileSync(new URL(f, d), 'utf8')) })),
);
const lire = (f: string) => sansCommentaires(readFileSync(new URL(f, UI), 'utf8'));
// Police propre à la teinte Nuit. JetBrains Mono, qu'elle servait aussi, reste pour le code (lot typographie, G7).
const POLICES = /Barlow/i;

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
    if (ouvre < 0) break;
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
/** Toutes les règles de style, y compris celles des blocs @media, @supports et @container. */
const toutes = (texte: string): Regle[] =>
  regles(texte).flatMap((r) =>
    r.prelude.startsWith('@font-face') ? [] : r.prelude.startsWith('@') ? toutes(r.corps) : [r],
  );

describe('verre-nuit.css retirée : plus aucune règle de la teinte « Nuit technique »', () => {
  it('la feuille verre-nuit.css n’existe plus, les autres feuilles du verre sont lues', () => {
    expect(existsSync(new URL('verre-nuit.css', UI))).toBe(false);
    expect(feuilles.length).toBeGreaterThan(40);
    expect(feuilles.map((f) => f.nom)).toContain('verre.css');
  });

  it("aucun sélecteur [data-teinte='nuit'] (ni aucun attribut data-teinte sur <html>) dans le CSS livré", () => {
    for (const { nom, css } of feuilles) {
      expect(css, nom).not.toMatch(/data-teinte=['"]?nuit/);
      expect(css, nom).not.toMatch(/html(\[[^\]]*\])*\[data-teinte/);
    }
  });

  it('aucune @font-face des polices de l’essai, aucune feuille ne cite verre-nuit.css', () => {
    for (const { nom, css } of feuilles) {
      for (const f of regles(css).filter((r) => r.prelude === '@font-face')) expect(f.corps, nom).not.toMatch(POLICES);
      expect(css, nom).not.toContain('verre-nuit');
    }
  });

  it('polices de l’essai et leurs licences retirées ; chaque police restante est servie par une feuille', () => {
    const fichiers = readdirSync(new URL('fonts/', UI));
    expect(fichiers.filter((f) => /barlow/i.test(f))).toEqual([]);
    // JetBrains Mono : seule la graisse 500 reste, pour le code (lot typographie) ; 600 et 700 servaient à Nuit.
    expect(fichiers.filter((f) => /jetbrains/i.test(f)).sort()).toEqual([
      'LICENSE-jetbrains-mono',
      'jetbrains-mono-latin-500-normal.woff2',
      'jetbrains-mono-latin-ext-500-normal.woff2',
    ]);
    const tout = feuilles.map((f) => f.css).join('\n');
    for (const f of fichiers.filter((x) => x.endsWith('.woff2') && !/jetbrains/i.test(x)))
      expect(tout, f).toContain(`./fonts/${f}`);
  });
});

describe('Verre violet seul : aucun jeton ni aucune police de la teinte Nuit', () => {
  it('aucun jeton --nuit-* défini ni lu', () => {
    for (const { nom, css } of feuilles) expect(css, nom).not.toMatch(/--nuit-[a-z]/);
  });

  it('le violet du verre reste celui de Verre violet, en sombre et en clair', () => {
    const verre = regles(lire('verre.css'));
    const sombre = verre.find((r) => r.prelude === "html[data-style='verre']")?.corps ?? '';
    const clair = verre.find((r) => r.prelude === "html[data-style='verre'][data-mantine-color-scheme='light']")?.corps;
    expect(sombre).toMatch(/--verre-violet:\s*#c4b5fd;/);
    expect(sombre).toMatch(/--verre-focus:\s*#74edee;/);
    expect(sombre).toMatch(/--verre-fond-page:\s*#080e49;/);
    expect(clair).toMatch(/--verre-violet:\s*#5b21b6;/);
    expect(clair).toMatch(/--verre-focus:\s*#6d28d9;/);
    expect(clair).toMatch(/--verre-fond-page:\s*#eef0f6;/);
  });

  it('aucune règle ne redéfinit le violet du verre ni la palette selon une teinte (fenêtres comprises)', () => {
    for (const { nom, css } of feuilles)
      for (const r of toutes(css).filter((x) => /--verre-violet:|--mantine-color-suivi-\d:/.test(x.corps)))
        expect(r.prelude, nom).not.toMatch(/data-teinte|data-fond/);
  });
});

describe('Verre violet seul : plus de reste de l’essai', () => {
  it('aucune famille de police Barlow demandée', () => {
    for (const { nom, css } of feuilles)
      for (const m of css.matchAll(/font-family:\s*([^;]+);/g)) expect(m[1], nom).not.toMatch(POLICES);
  });

  it('aucun coin propre à l’essai (--nuit-rayon-commande) ni liseré lumineux (--nuit-lisere)', () => {
    for (const { nom, css } of feuilles) expect(css, nom).not.toMatch(/nuit-(rayon|lisere)/);
  });

  it('transparence réduite et contraste renforcé : seules les règles de Verre violet subsistent', () => {
    for (const { nom, css } of feuilles)
      for (const r of regles(css).filter((x) =>
        x.prelude.startsWith('@media (prefers-reduced-transparency: reduce), (prefers-contrast: more)'),
      ))
        expect(r.corps, nom).not.toContain('data-teinte');
  });

  it('navigateur sans backdrop-filter : aucun repli propre à la teinte Nuit', () => {
    for (const { nom, css } of feuilles)
      for (const r of regles(css).filter((x) => x.prelude.startsWith('@supports not')))
        expect(r.corps, nom).not.toContain('data-teinte');
  });

  it('contraste renforcé : aucun bloc propre à la teinte Nuit', () => {
    for (const { nom, css } of feuilles)
      for (const r of regles(css).filter((x) => x.prelude.startsWith('@media (prefers-contrast: more)')))
        expect(r.corps, nom).not.toContain('data-teinte');
  });

  it('plus exportée par la charte ni chargée par l’interface', () => {
    const pkg = readFileSync(new URL('../package.json', import.meta.url), 'utf8');
    expect(pkg).not.toContain('verre-nuit.css');
    const main = readFileSync(new URL('main.tsx', WEB), 'utf8');
    expect(main).not.toContain('verre-nuit.css');
    expect(main).toContain("import '@suivi/ui/verre.css';");
  });
});
