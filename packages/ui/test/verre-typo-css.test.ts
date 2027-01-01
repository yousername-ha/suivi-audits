/* Typographie et menus du style « Verre » (lot du RSSI du 06/12/2026) : verre-typo.css ne touche que le style « Verre »
   (chaque sélecteur commence par html[data-style='verre'][data-mantine-color-scheme]) ; l'échelle est en jetons (titre
   de page 20 px, section 17 px, carte 14 px, corps 13 px, libellés 12 px, chiffres clés 17, 22 et 32 px, ADR 0124) ; aucune
   taille de texte sous 12 px ; graisses 400, 500, 600 et 700 ; aucun espacement des lettres au-delà de 0,02 em sous le style « Verre »
   (remise à zéro de poids d'identifiant, qu'aucune règle antérieure ne dépasse) ; chasse fixe déclarée et servie avec
   l'application ; plaque du pied de fenêtre réservée aux vrais pieds (G2). */
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const brut = (f: string) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const lire = (f: string) => brut(f).replace(/\/\*[\s\S]*?\*\//g, '');
const css = lire('verre-typo.css');
const PORTEE = "html[data-style='verre'][data-mantine-color-scheme]";

interface Regle {
  prelude: string;
  corps: string;
  /** Règles @ englobantes (@media, @container), de l'extérieur vers l'intérieur. */
  contexte: string[];
}
/** Règles d'une feuille, @media et @container ouverts (accolades équilibrées). */
function regles(texte: string, contexte: string[] = []): Regle[] {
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
    const bloc = texte.slice(ouvre + 1, j);
    if (/^@(media|container|supports)\b/.test(prelude)) out.push(...regles(bloc, [...contexte, prelude]));
    else out.push({ prelude, corps: bloc, contexte });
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
/** Déclarations d'un bloc (propriété, valeur), sous-blocs exclus. */
const declarations = (bloc: string) =>
  bloc
    .replace(/[^;{}]*\{[^{}]*\}/g, '')
    .split(';')
    .map((d) => d.trim())
    .filter((d) => d.includes(':'))
    .map((d) => [d.slice(0, d.indexOf(':')).trim(), d.slice(d.indexOf(':') + 1).trim()] as const);
const valeur = (bloc: string, propriete: string) => declarations(bloc).find(([p]) => p === propriete)?.[1] ?? '';

/** Spécificité (identifiants, classes, éléments) ; :is(), :not() et :has() valent leur argument le plus fort,
    :where() rien, les pseudo-éléments comptent comme des éléments. */
function spec(selecteur: string): [number, number, number] {
  const plus = (a: number[], b: number[]) => [a[0]! + b[0]!, a[1]! + b[1]!, a[2]! + b[2]!] as [number, number, number];
  const max = (liste: string[]) =>
    liste.map(spec).reduce((m, s) => (comparer(s, m) > 0 ? s : m), [0, 0, 0] as [number, number, number]);
  let s: [number, number, number] = [0, 0, 0];
  let reste = selecteur;
  // Pseudo-classes fonctionnelles, de la plus intérieure à la plus extérieure.
  for (;;) {
    const m = /:(is|not|has|where|nth-child|nth-of-type|nth-last-child)\(([^()]*)\)/.exec(reste);
    if (!m) break;
    const arguments_ = selecteurs(m[2]!.replace(/^\s*[>+~]\s*/, ''));
    if (m[1] === 'where') s = plus(s, [0, 0, 0]);
    else if (m[1]!.startsWith('nth')) s = plus(s, [0, 1, 0]);
    else s = plus(s, max(arguments_));
    reste = reste.slice(0, m.index) + reste.slice(m.index + m[0].length);
  }
  reste = reste.replace(/\[[^\]]*\]/g, () => {
    s = plus(s, [0, 1, 0]);
    return ' ';
  });
  reste = reste.replace(/::[\w-]+/g, () => {
    s = plus(s, [0, 0, 1]);
    return ' ';
  });
  s = plus(s, [(reste.match(/#[\w-]+/g) ?? []).length, 0, 0]);
  s = plus(s, [0, (reste.match(/\.[\w-]+|:[\w-]+/g) ?? []).length, 0]);
  s = plus(s, [0, 0, (reste.replace(/[.#:][\w-]+/g, ' ').match(/(^|[\s>+~])[a-z][\w-]*/gi) ?? []).length]);
  return s;
}
function comparer(a: readonly number[], b: readonly number[]) {
  for (let k = 0; k < 3; k++) if (a[k] !== b[k]) return a[k]! - b[k]!;
  return 0;
}

const liste = regles(css);
const styles = liste.filter((r) => !r.prelude.startsWith('@'));
/** Valeur d'un jeton posé sur la portée (dernier bloc qui le définit). */
const jeton = (nom: string) =>
  liste
    .filter((r) => r.prelude === PORTEE)
    .map((r) => valeur(r.corps, nom))
    .filter(Boolean)
    .at(-1) ?? '';
/** Taille en pixels d'une longueur simple (rem ou px), sinon NaN. */
const pixels = (v: string) => {
  const plancher = /^max[(]([0-9]+)px, [0-9.]+rem[)]$/.exec(v);
  if (plancher) return Number(plancher[1]);
  const m = /^(-?\d*\.?\d+)(rem|px)$/.exec(v.trim());
  return m ? Number(m[1]) * (m[2] === 'rem' ? 16 : 1) : Number.NaN;
};

describe('verre-typo.css : limitée au style « Verre »', () => {
  it('chaque sélecteur commence par la portée du style « Verre » ; ni :root, ni !important, ni teinte Nuit', () => {
    expect(styles.length).toBeGreaterThan(60);
    for (const r of styles) for (const s of selecteurs(r.prelude)) expect(s.startsWith(PORTEE), s).toBe(true);
    expect(css).not.toMatch(/:root\b/);
    expect(css).not.toContain('!important');
    expect(css).not.toContain('data-teinte');
    expect(css).not.toContain('@import');
    // Seules règles @ autres que @media et @container : les variantes latines des deux polices.
    expect(liste.filter((r) => r.prelude.startsWith('@')).map((r) => r.prelude)).toEqual(Array(4).fill('@font-face'));
  });

  it('chargée après toutes les autres feuilles et exportée par la charte', () => {
    const pkg = JSON.parse(brut('../package.json')) as { exports: Record<string, string> };
    expect(pkg.exports['./verre-typo.css']).toBe('./src/verre-typo.css');
    const main = readFileSync(new URL('../../../apps/web/src/main.tsx', import.meta.url), 'utf8');
    const feuilles = [...main.matchAll(/^import '(@suivi\/ui\/[^']+\.css|\.\/[^']+\.css)';/gm)].map((m) => m[1]);
    expect(feuilles.at(-1)).toBe('@suivi/ui/verre-typo.css');
    expect(feuilles.filter((f) => f === '@suivi/ui/verre-typo.css')).toHaveLength(1);
  });
});

describe('verre-typo.css : échelle en jetons', () => {
  it('jetons de l’échelle validée par le RSSI', () => {
    expect(jeton('--verre-titre-page')).toBe('1.35rem');
    expect(jeton('--verre-titre-page-graisse')).toBe('600');
    expect(jeton('--verre-titre-page-interligne')).toBe('1.25');
    expect(jeton('--verre-titre-page-espacement')).toBe('-0.02em');
    expect(jeton('--verre-titre-section')).toBe('1.15rem');
    expect(jeton('--verre-titre-section-graisse')).toBe('600');
    expect(jeton('--verre-titre-section-interligne')).toBe('1.3');
    expect(jeton('--verre-titre-section-espacement')).toBe('-0.01em');
    expect(jeton('--verre-titre-fenetre')).toBe('1.08rem');
    expect(jeton('--verre-titre-carte')).toBe('0.95rem');
    expect(jeton('--verre-titre-carte-graisse')).toBe('600');
    expect(jeton('--verre-titre-carte-interligne')).toBe('1.35');
    expect(jeton('--verre-texte-corps')).toBe('max(13px, 0.875rem)');
    expect(jeton('--verre-texte-corps-graisse')).toBe('400');
    expect(jeton('--verre-texte-corps-interligne')).toBe('1.5');
    expect(jeton('--verre-texte-libelle')).toBe('var(--verre-texte-min)');
    expect(jeton('--verre-texte-libelle-graisse')).toBe('500');
    expect(jeton('--verre-texte-libelle-interligne')).toBe('1.4');
    expect(jeton('--verre-pastille-graisse')).toBe('600');
    expect(jeton('--verre-menu-taille')).toBe('var(--verre-texte-min)');
    expect(jeton('--verre-menu-graisse')).toBe('500');
    expect(jeton('--verre-menu-graisse-active')).toBe('600');
    expect(jeton('--verre-menu-groupe')).toBe('var(--verre-texte-min)');
    expect([jeton('--verre-chiffre-s'), jeton('--verre-chiffre-m'), jeton('--verre-chiffre-l')]).toEqual([
      '1.15rem',
      '1.5rem',
      '2.15rem',
    ]);
    expect(jeton('--verre-chiffre-graisse')).toBe('700');
    // Plancher de 12 px défini par verre.css (jeton existant).
    expect(lire('verre.css')).toMatch(/--verre-texte-min:\s*max\(12px, 0\.8125rem\);/);
  });

  it('échelle compacte : base à 92,5 %, dessins compensés, écran mural inchangé (ADR 0124)', () => {
    const base = lire('styles.css');
    expect(base).toMatch(/html \{\s*--suivi-compact: 0\.925;/);
    expect(base).toContain('calc(max(87.5%, min(82.5% + 0.2vw, 100%) * var(--suivi-compact)) * var(--suivi-echelle));');
    expect(base).toMatch(
      /html\[data-mur\] \{\s*font-size: calc\(clamp\(87\.5%, 82\.5% \+ 0\.2vw, 100%\) \* var\(--suivi-echelle\)/,
    );
    expect(jeton('--verre-texte-dessin')).toBe('calc(var(--verre-texte-min) / 0.925)');
    const mur = styles.find((r) => r.prelude === `${PORTEE}[data-mur]`)!;
    expect(valeur(mur.corps, '--verre-titre-page')).toBe('1.5rem');
    expect(valeur(mur.corps, '--verre-chiffre-l')).toBe('2.5rem');
  });

  it('un seul titre de page : h1 de la page aux jetons du titre, de poids d’identifiant', () => {
    const h1 = styles.find((r) => r.prelude === `${PORTEE} .app-main h1:not(#_)`)!;
    expect(valeur(h1.corps, 'font-size')).toBe('var(--verre-titre-page)');
    expect(valeur(h1.corps, 'font-weight')).toBe('var(--verre-titre-page-graisse)');
    expect(valeur(h1.corps, 'line-height')).toBe('var(--verre-titre-page-interligne)');
    expect(valeur(h1.corps, 'letter-spacing')).toBe('var(--verre-titre-page-espacement)');
  });

  it('surtitre de famille sur toutes les familles, en casse de phrase, une couleur par famille', () => {
    const avant = styles.find((r) => r.prelude.endsWith('::before') && r.corps.includes('attr(data-famille-libelle)'))!;
    expect(avant.prelude).toContain('.app-main[data-famille]');
    expect(avant.prelude).not.toMatch(/data-famille='/);
    expect(valeur(avant.corps, 'font-size')).toBe('var(--verre-texte-libelle)');
    expect(valeur(avant.corps, 'font-weight')).toBe('600');
    for (const famille of ['organisation', 'pilotage', 'risques', 'conformite', 'actions', 'resilience', 'documents'])
      expect(
        styles.some(
          (r) => r.prelude === `${PORTEE} .app-main[data-famille='${famille}']::before` && valeur(r.corps, 'color'),
        ),
        famille,
      ).toBe(true);
  });

  it('sections à 17 px, cartes et sous-sections à 14 px, fenêtres à 16 px ; second titre de la DdA masqué visuellement', () => {
    const section = styles.find((r) => r.corps.includes('var(--verre-titre-section)'))!;
    expect(section.prelude).toContain(':is(h2,');
    expect(valeur(section.corps, 'letter-spacing')).toBe('var(--verre-titre-section-espacement)');
    const carte = styles.find((r) => r.corps.includes('font-size: var(--verre-titre-carte)'))!;
    for (const vise of ['h3', '.swotc-titre', '.ris-tuile__titre', 'p.texte-titre', '.mantine-Modal-title'])
      expect(carte.prelude, vise).toContain(vise);
    expect(
      styles.some((r) => r.prelude.includes('.liste-outils__titre') && r.corps.includes('--verre-titre-section)')),
    ).toBe(true);
    const dda = styles.find((r) => r.prelude.includes('.dda-heading > .titre-explique > h2'))!;
    expect(valeur(dda.corps, 'clip-path')).toBe('inset(50%)');
    expect(valeur(dda.corps, 'position')).toBe('absolute');
  });
});

describe('verre-typo.css : plancher de 12 px, graisses, espacement', () => {
  it('aucune taille de texte sous 12 px : jetons, plancher, ou compensation d’échelle des dessins', () => {
    const tailles = styles.flatMap((r) =>
      declarations(r.corps)
        .filter(([p]) => p === 'font-size')
        .map(([, v]) => [r.prelude, v] as const),
    );
    /** Règles @ englobant la déclaration `v` du sélecteur `prelude`. */
    const contexteDe = (prelude: string, v: string) =>
      styles.find((r) => r.prelude === prelude && valeur(r.corps, 'font-size') === v)!.contexte.join(' ');
    expect(tailles.length).toBeGreaterThan(30);
    for (const [prelude, v] of tailles) {
      const permis =
        v === 'inherit' ||
        /^var\(--verre-(titre-page|titre-section|titre-fenetre|titre-carte|texte-corps|texte-libelle|texte-min|menu-taille|menu-groupe|chiffre-[sml])\)$/.test(
          v,
        ) ||
        /^max\(var\(--verre-texte-min\), min\([\d.]+em, var\(--verre-texte-corps\)\)\)$/.test(v) ||
        // Texte d'un dessin SVG : 12 px multipliés par le rapport viewBox / taille affichée (supérieur à 1).
        /^calc\(var\(--verre-texte-(?:min|dessin)\) (\* [\d.]+ \/ [\d.]+|\/ [\d.]+|\* [\d.]+)\)$/.test(v);
      expect(permis, `${prelude} : ${v}`).toBe(true);
      if (v.startsWith('calc(')) {
        const facteur = Function(
          `return ${v.replace(/^calc\(var\(--verre-texte-(?:min|dessin)\) /, '1 ').replace(/\)$/, '')}`,
        )() as number;
        // Échelle d'affichage du dessin (taille affichée / viewBox) : 12 px × facteur × échelle ≥ 12 px.
        // Un dessin dont la taille affichée est en rem rétrécit avec la base (0,925) : il doit prendre le jeton compensé.
        const conteneur = /min-width: ([\d.]+)em/.exec(contexteDe(prelude, v))?.[1];
        const echelle = prelude.includes('.graph-histogramme')
          ? (conteneur ? Number(conteneur) * 16 : 240) / 420 // largeur minimale du palier (240 px par défaut) / 420
          : prelude.includes('.graph-sous-centre')
            ? 1.2 // anneau de 7,5 rem au moins pour un viewBox de 100
            : prelude.includes('.neon-ring-centre')
              ? 0.4 // mini-anneau de 4 rem pour un viewBox de 160
              : prelude.includes('.dda-ring-label')
                ? 136 / 140 // anneau de 8,5 rem pour un viewBox de 140
                : prelude.includes('.ps__sigle')
                  ? 56 / 44 // pastille de 3,5 rem pour un viewBox de 44
                  : Number.NaN;
        if (!prelude.includes('.graph-histogramme')) expect(v, prelude).toContain('--verre-texte-dessin');
        expect(facteur * echelle, `${prelude} : ${v}`).toBeGreaterThanOrEqual(1 - 1e-9);
      }
    }
    // Jetons de taille : 13 px au moins à la base de 14,8 px (écran de travail).
    for (const nom of [
      '--verre-titre-page',
      '--verre-titre-section',
      '--verre-titre-carte',
      '--verre-texte-corps',
      '--verre-titre-fenetre',
    ])
      expect(
        jeton(nom).startsWith('max(') ? pixels(jeton(nom)) : pixels(jeton(nom)) * 0.925,
        nom,
      ).toBeGreaterThanOrEqual(13);
  });

  it('graisses 400, 500, 600 et 700 seulement', () => {
    for (const r of styles)
      for (const [p, v] of declarations(r.corps))
        if (p === 'font-weight')
          expect(/^(400|500|600|700|var\(--verre-[\w-]*graisse[\w-]*\))$/.test(v), `${r.prelude} : ${v}`).toBe(true);
    for (const r of liste.filter((x) => x.prelude === '@font-face'))
      expect(valeur(r.corps, 'font-weight')).toBe(valeur(r.corps, 'font-family') === "'Open Sans'" ? '300 800' : '500');
  });

  it('remise à zéro des capitales et de l’espacement, de poids d’identifiant, pseudo-éléments compris', () => {
    const zero = styles.find((r) => selecteurs(r.prelude).includes(`${PORTEE} :not(#_)`))!;
    expect(selecteurs(zero.prelude)).toEqual([
      `${PORTEE} :not(#_)`,
      `${PORTEE} :not(#_)::before`,
      `${PORTEE} :not(#_)::after`,
    ]);
    expect(valeur(zero.corps, 'letter-spacing')).toBe('0');
    expect(valeur(zero.corps, 'text-transform')).toBe('none');
    expect(valeur(zero.corps, 'font-variant-caps')).toBe('normal');
    // Dans la feuille, aucun espacement au-delà de 0,02 em (titres resserrés seulement).
    for (const r of styles)
      for (const [p, v] of declarations(r.corps))
        if (p === 'letter-spacing')
          expect(/^(0|var\(--verre-titre-(page|section)-espacement\))$/.test(v), `${r.prelude} : ${v}`).toBe(true);
    expect(jeton('--verre-titre-page-espacement')).toBe('-0.02em');
  });

  it('aucune règle antérieure n’espace les lettres de plus de 0,02 em sous le style « Verre » sans être remise à zéro', () => {
    const main = readFileSync(new URL('../../../apps/web/src/main.tsx', import.meta.url), 'utf8');
    const importes = [...main.matchAll(/^import '(\.\/app\.css|@suivi\/ui\/([\w-]+\.css))';$/gm)];
    const charte = (f: string) =>
      lire(f).replace(/@import '\.\/([\w-]+\.css)';/g, (_, importee: string) => lire(importee));
    const appCss = readFileSync(new URL('../../../apps/web/src/app.css', import.meta.url), 'utf8').replace(
      /\/\*[\s\S]*?\*\//g,
      '',
    );
    const zero = spec(`${PORTEE} :not(#_)`);
    // Contrôle du calcul : poids d'identifiant de la remise à zéro, :where() sans poids, :is() à son argument le plus fort.
    expect(zero).toEqual([1, 2, 1]);
    expect(spec("html[data-style='verre'] .a:where(#b) > p::before")).toEqual([0, 2, 3]);
    expect(spec('.x :is(.a, .b .c, #d) span')).toEqual([1, 1, 1]);
    const fautives: string[] = [];
    let examinees = 0;
    for (const m of importes) {
      if (m[2] === 'verre-typo.css') continue;
      const texte = m[1] === './app.css' ? appCss : charte(m[2]!);
      for (const r of regles(texte)) {
        if (r.prelude.startsWith('@')) continue;
        const espacement = valeur(r.corps, 'letter-spacing');
        if (!espacement || /^(0|normal|0em|-[\d.]+em|0\.0[12]em|0\.02em)$/.test(espacement)) continue;
        if (/^[\d.]+em$/.test(espacement) && Number.parseFloat(espacement) <= 0.02) continue;
        for (const s of selecteurs(r.prelude)) {
          // Teinte Nuit retirée : hors du lot (les styles « Sauge » et « Clair bleuté » sont retirés, ADR 0121).
          if (/data-teinte='nuit'/.test(s)) continue;
          examinees++;
          const important = /!important/.test(espacement);
          if (important || comparer(spec(s), zero) >= 0) fautives.push(`${m[2] ?? 'app.css'} ${s} : ${espacement}`);
        }
      }
    }
    expect(examinees).toBeGreaterThan(20);
    expect(fautives).toEqual([]);
  });
});

describe('verre-typo.css : polices', () => {
  it('Open Sans partout ; chasse fixe déclarée, servie avec l’application, réservée au code', () => {
    expect(jeton('--verre-police')).toMatch(/^'Open Sans',/);
    expect(jeton('--verre-police-code')).toMatch(/^'JetBrains Mono', /);
    expect(css).not.toContain('ui-monospace');
    expect(jeton('--mantine-font-family-monospace')).toBe('var(--verre-police)');
    expect(existsSync(new URL('../src/fonts/LICENSE-open-sans', import.meta.url))).toBe(true);
    for (const subset of ['latin', 'latin-ext'])
      expect(css).toContain('fonts/open-sans-' + subset + '-wght-normal.woff2');
    for (const face of liste.filter((r) => r.prelude === '@font-face')) {
      expect(valeur(face.corps, 'font-family')).toBe(
        face.corps.includes('fonts/open-sans-') ? "'Open Sans'" : "'JetBrains Mono'",
      );
      const url = /url\('\.\/(fonts\/[\w-]+\.woff2)'\)/.exec(face.corps)?.[1];
      expect(url, face.corps).toBeTruthy();
      expect(existsSync(new URL(`../src/${url}`, import.meta.url)), url).toBe(true);
    }
    expect(css).not.toMatch(/url\((?!'\.\/fonts\/)/);
    expect(existsSync(new URL('../src/fonts/LICENSE-jetbrains-mono', import.meta.url))).toBe(true);
    const code = styles.find((r) => valeur(r.corps, 'font-family') === 'var(--verre-police-code)')!;
    for (const vise of ['code', 'pre', 'kbd', '.mantine-Code-root']) expect(code.prelude).toContain(vise);
    const sans = styles.find((r) => r.prelude.includes('.pc-mono') && r.corps.includes('tabular-nums'))!;
    for (const vise of ['.mono', '.parc-mono', '.veille-code', '.ps__sigle', 'time', '.mantine-Table-td'])
      expect(sans.prelude).toContain(vise);
    expect(valeur(sans.corps, 'font-family')).toBe('var(--verre-police)');
  });
});

describe('verre-typo.css : menu latéral', () => {
  it('menu à 12 px, entrée active en 600, intitulés de groupe à 12 px en 600, libellés sur une ligne', () => {
    expect(jeton('--suivi-nav-l')).toBe('16.5rem');
    const lien = styles.find((r) => r.prelude === `${PORTEE} .nav-neon .mantine-NavLink-label:not(#_)`)!;
    expect(valeur(lien.corps, 'font-size')).toBe('var(--verre-menu-taille)');
    expect(valeur(lien.corps, 'font-weight')).toBe('var(--verre-menu-graisse)');
    const ligne = styles.find((r) => r.prelude.includes('.nav-neon :is(.mantine-NavLink-label, .nav-libelle)'))!;
    expect(valeur(ligne.corps, 'white-space')).toBe('nowrap');
    expect(valeur(ligne.corps, 'text-overflow')).toBe('ellipsis');
    const actif = styles.find(
      (r) => r.corps.includes('var(--verre-menu-graisse-active)') && r.prelude.includes('[data-active]'),
    )!;
    expect(actif.prelude).toContain("[aria-current='page']");
    const groupe = styles.find((r) => r.prelude === `${PORTEE} .nav-neon .nav-caption:not(#_)`)!;
    expect(valeur(groupe.corps, 'font-size')).toBe('var(--verre-menu-groupe)');
  });

  // Décision du RSSI du 10/12/2026 (« Rouge = critique seul », F21) : la pastille n'est plus toujours rouge (auparavant :
  // `.shell-nav .nav-pastille` rouge #c92a2a) ; rouge pour les alertes critiques, grise pour tout autre compteur.
  it('seule la pastille d’alerte, rouge pour une alerte critique, grise sinon ; recherche en superposition opaque', () => {
    const compte = styles.find((r) => r.prelude === `${PORTEE} .nav-neon .nav-compte:not(#_)`)!;
    expect(valeur(compte.corps, 'display')).toBe('none');
    const plat = (r: Regle) => r.prelude.replace(/\s+/g, ' ');
    const pastille = styles.find((r) => plat(r) === `${PORTEE} .shell-nav .nav-pastille:not(#_)`)!;
    expect(valeur(pastille.corps, 'background')).toBe('var(--nav-pastille-neutre-fond)');
    expect(valeur(pastille.corps, 'color')).toBe('var(--nav-pastille-neutre-texte)');
    const rouge = styles.find((r) => plat(r) === `${PORTEE} .shell-nav .nav-pastille[data-alerte='rouge']:not(#_)`)!;
    expect(valeur(rouge.corps, 'background')).toBe('#c92a2a');
    expect(valeur(rouge.corps, 'color')).toBe('#fff');
    const recherche = styles.find((r) => r.prelude.includes('.nav-recherche__resultats'))!;
    expect(valeur(recherche.corps, 'background')).toBe('var(--verre-surface-opaque)');
  });
});

describe('plaque du pied de fenêtre (G2) : réservée aux vrais pieds', () => {
  it('rangée .fenetre-actions, ou dernier groupe de boutons posé directement sous le corps de la fenêtre', () => {
    const pied = '.mantine-Group-root:last-child:has(> .mantine-Button-root)';
    for (const f of ['verre.css', 'verre-clair.css']) {
      const texte = lire(f);
      const plaques = regles(texte).filter((r) => r.prelude.includes('.fenetre-actions,') && r.prelude.includes(pied));
      expect(plaques.length, f).toBeGreaterThan(0);
      for (const r of plaques) {
        const s = r.prelude.replace(/\s+/g, ' ');
        // Le groupe n'est retenu que s'il est l'enfant d'une pile elle-même enfant directe du corps d'une fenêtre.
        expect(s, f).toContain(
          `${pied}:where( :is(.mantine-Modal-content:not(.retex-modal), .mantine-Drawer-content:not(.nav-tiroir)) > :is(.mantine-Modal-body, .mantine-Drawer-body) > .mantine-Stack-root > * )`,
        );
        expect(s.split(pied).length - 1, f).toBe(1);
      }
    }
  });
});

describe('graphiques : noms des barres hors du dessin', () => {
  it('noms des catégories en texte de la page (12 px en Verre), masqués par la règle de base', () => {
    const composant = brut('graphiques.tsx');
    expect(composant).toContain('className="graph-axe graph-axe--categorie"');
    expect(composant).toMatch(/<ul className="graph-categories" aria-hidden="true">/);
    expect(lire('styles.css')).toMatch(/\.graph-categories \{\s*display: none;\s*\}/);
    const liste_ = styles.find((r) => r.prelude === `${PORTEE} .graph-histogramme .graph-categories`)!;
    expect(valeur(liste_.corps, 'display')).toBe('grid');
    expect(valeur(liste_.corps, 'font-size')).toBe('var(--verre-texte-libelle)');
    const masque = styles.find((r) => r.prelude.includes('.graph-axe--categorie'))!;
    expect(valeur(masque.corps, 'display')).toBe('none');
  });
});

describe('retouches du RSSI du 07/12/2026', () => {
  it('onglets du module Vulnérabilités : pictogramme et nom pour chaque rubrique en Verre', () => {
    const regle = styles.find((r) => r.prelude.includes('.onglet-rubrique__libelle.sr-only'))!;
    expect(regle.prelude.startsWith(PORTEE)).toBe(true);
    expect(valeur(regle.corps, 'position')).toBe('static');
    expect(valeur(regle.corps, 'clip-path')).toBe('none');
    // Plus aucune règle ne masque le nom des rubriques inactives.
    expect(css).not.toMatch(/\.onglet-rubrique:not\(\[aria-current='page'\]\)/);
  });

  it('identifiants CVE d’un seul tenant en Verre', () => {
    const regle = styles.find((r) => r.prelude === `${PORTEE} .cve-id`)!;
    expect(valeur(regle.corps, 'white-space')).toBe('nowrap');
  });
});

describe('Kanban des actions : titre des cartes entier', () => {
  it('titre de carte sur trois lignes au plus, sans gélule ni voile qui rogne les coins', () => {
    const bouton = styles.find((r) => r.prelude === `${PORTEE} .grc-kanban .tache-carte .mantine-Button-root:not(#_)`)!;
    expect(valeur(bouton.corps, 'block-size')).toBe('auto');
    expect(valeur(bouton.corps, 'background')).toBe('none');
    expect(valeur(bouton.corps, 'border-radius')).toBe('0.375rem');
    const libelle = styles.find(
      (r) => r.prelude === `${PORTEE} .grc-kanban .tache-carte .mantine-Button-label:not(#_)`,
    )!;
    expect(valeur(libelle.corps, 'font-size')).toBe('var(--verre-titre-carte)');
    expect(valeur(libelle.corps, 'line-clamp')).toBe('3');
    const voile = styles.find((r) => r.prelude.endsWith('.tache-carte .mantine-Button-root:not(#_)::before'))!;
    expect(valeur(voile.corps, 'content')).toBe('none');
  });
});
