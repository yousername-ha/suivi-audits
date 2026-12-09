/* Tuile chiffrée commune, feuilles de style (décision du RSSI du 08/12/2026, « Libellé, chiffre, précision ») : l'ordre de
   lecture vient du balisage, plus d'un correctif CSS qui dépendait de l'ordre des paragraphes d'une carte ; la tuile
   pleine, la rangée compacte et les cartes de chiffres sont sur l'échelle commune du style « Verre » (28 px) ; les
   règles propres aux anciennes tuiles d'écran ont disparu ; les autres styles gardent leur présentation. */
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const lire = (f: string) =>
  readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const feuilles = readdirSync(new URL('../src/', import.meta.url)).filter((f) => f.endsWith('.css'));
const PORTEE = "html[data-style='verre'][data-mantine-color-scheme]";

/** Règles les plus internes (celles d'un @media comprises) : prélude normalisé et corps. */
const regles = (css: string) =>
  [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
    prelude: m[1]!.replace(/\s+/g, ' ').trim(),
    corps: m[2]!,
  }));
/** Sélecteurs d'une liste, coupée aux virgules de premier niveau (hors parenthèses). */
const selecteurs = (prelude: string) => {
  const out: string[] = [];
  let profondeur = 0,
    debut = 0;
  for (let i = 0; i < prelude.length; i++) {
    const c = prelude[i];
    if (c === '(') profondeur++;
    else if (c === ')') profondeur--;
    else if (c === ',' && profondeur === 0) {
      out.push(prelude.slice(debut, i).trim());
      debut = i + 1;
    }
  }
  out.push(prelude.slice(debut).trim());
  return out;
};
const valeur = (corps: string, prop: string) => new RegExp(`(?:^|[;\\s])${prop}:\\s*([^;]+);`).exec(corps)?.[1]?.trim();

describe('ordre de lecture : le balisage, pas un correctif CSS', () => {
  it('le correctif « libellé puis chiffre » des cartes (F5) et les règles « chiffre puis libellé » ont disparu', () => {
    for (const f of ['verre.css', 'verre-typo.css', 'verre-sobre.css', 'verre-clair.css', 'verre-lisibilite.css']) {
      const css = lire(f);
      expect(css, f).not.toContain(':has(+ p.texte-appuye');
      expect(css, f).not.toContain('p.mantine-Text-root:first-child');
      expect(css, f).not.toContain('p.texte-appuye:first-child');
    }
  });

  it('cartes de chiffres : libellé et précision en libellés, par leurs classes', () => {
    const r = regles(lire('verre-typo.css')).find((x) => x.prelude.includes('.carte-chiffre__libelle'))!;
    expect(r.prelude.startsWith(PORTEE)).toBe(true);
    for (const c of ['.carte-chiffre__detail', '.rangee-chiffres__libelle', '.rangee-chiffres__detail'])
      expect(r.prelude).toContain(c);
    expect(valeur(r.corps, 'font-size')).toBe('var(--verre-texte-libelle)');
    expect(valeur(r.corps, 'font-weight')).toBe('var(--verre-texte-libelle-graisse)');
  });

  it('tuiles des Vulnérabilités : libellé, chiffre puis précision dans la grille, sans réordonnancement', () => {
    const r = regles(lire('neon-vulnerabilites.css')).find(
      (x) => x.prelude.endsWith('.pc-tuile') && valeur(x.corps, 'grid-template-areas'),
    )!;
    const zones = valeur(r.corps, 'grid-template-areas')!.match(/'[^']+'/g)!;
    expect(zones).toEqual([
      "'icone . rang'",
      "'libelle libelle libelle'",
      "'chiffre chiffre ondes'",
      "'detail detail detail'",
    ]);
    const detail = regles(lire('neon-vulnerabilites.css')).find(
      (x) => x.prelude.endsWith('.pc-tuile > .pc-tuile__detail') && valeur(x.corps, 'grid-area'),
    );
    expect(valeur(detail!.corps, 'grid-area')).toBe('detail');
  });
});

describe('échelle commune du style « Verre »', () => {
  const typo = regles(lire('verre-typo.css'));
  const taille = (t: 's' | 'm' | 'l') =>
    typo.find((x) => valeur(x.corps, 'font-size') === `var(--verre-chiffre-${t})`)!;

  it('tuile pleine, rangée compacte et cartes de chiffres à 28 px (M), plus à 40 px', () => {
    for (const c of ['.ris-tuile__nombre', '.rangee-chiffres__valeur', '.carte-chiffre__valeur', '.pc-tuile b'])
      expect(taille('m').prelude, c).toContain(c);
    expect(taille('l').prelude).not.toContain('.ris-tuile__nombre');
  });

  it('« / total » à 20 px (S)', () => {
    for (const c of ['.ris-tuile__sur', '.rangee-chiffres__sur']) expect(taille('s').prelude, c).toContain(c);
  });
});

describe('une tuile commune, plus de tuiles propres à un écran', () => {
  it('aucune règle ne vise plus les parties des anciennes tuiles', () => {
    for (const f of feuilles)
      for (const ancien of [
        '.docv-tuile__',
        '.taches-tuile__valeur',
        '.taches-tuile__titre',
        '.vr-verre__nombre',
        '.vr-verre__libelle',
        '.contexte-bref__chiffre',
        '.contexte-bref__detail',
        '.contexte-bref__texte',
        '.fs-stat > strong',
        '.fs-stat > small',
        '.fs-stat > span',
        '.impv-chiffres strong',
        '--vr-teinte: var(--verre-texte-fort)',
      ])
        expect(lire(f), `${f} ${ancien}`).not.toContain(ancien);
  });

  it('présentation sobre : cadre à spécificité nulle, que l’écran qui a le sien garde', () => {
    const cadre = regles(lire('styles.css')).find((x) => x.prelude === ':where(.ris-tuile)')!;
    expect(valeur(cadre.corps, 'border')).toBe('var(--suivi-trait-l) solid var(--mantine-color-default-border)');
    expect(valeur(cadre.corps, 'border-radius')).toBe('var(--mantine-radius-lg)');
    const action = regles(lire('styles.css')).find((x) => x.prelude === '.ris-tuile--action')!;
    expect(valeur(action.corps, 'text-decoration')).toBe('none');
    expect(valeur(action.corps, 'font')).toBe('inherit');
  });

  it('cinq teintes d’état, dans la présentation sobre comme dans le verre', () => {
    const sobre = lire('styles.css'),
      verre = lire('verre.css');
    for (const ton of ['alerte', 'danger', 'seuil', 'avance', 'succes']) {
      expect(sobre, ton).toContain(`.ris-tuile[data-ton='${ton}'] .ris-tuile__nombre`);
      expect(verre, ton).toContain(`html[data-style='verre'] .ris-tuile[data-ton='${ton}'] {`);
    }
  });

  it('verre : teinte du chiffre par --tuile-teinte, survol et filtre actif des tuiles cliquables', () => {
    const verre = regles(lire('verre.css'));
    const base = verre.find((x) => x.prelude === "html[data-style='verre'] .ris-tuile")!;
    expect(valeur(base.corps, '--tuile-teinte')).toBe('var(--verre-texte-fort)');
    const nombre = verre.find((x) => x.prelude === "html[data-style='verre'] .ris-tuile__nombre")!;
    expect(valeur(nombre.corps, 'color')).toBe('var(--tuile-teinte)');
    const presse = verre.find((x) => x.prelude.includes(".ris-tuile--action[aria-pressed='true']"))!;
    expect(valeur(presse.corps, 'border-color')).toContain('var(--tuile-teinte)');
    // Teintes décoratives propres à un écran : par la même variable.
    for (const [f, c] of [
      ['verre-documents.css', ".docv-tuile[data-tuile='web']"],
      ['verre.css', ".vr-verre__tuile[data-statut='sans-objet']"],
    ] as const) {
      const r = regles(lire(f)).find((x) => x.prelude.endsWith(c))!;
      expect(valeur(r.corps, '--tuile-teinte'), c).toMatch(/^var\(--verre-/);
    }
  });

  it('chaque règle des feuilles du verre reste limitée au style « Verre »', () => {
    for (const f of ['verre.css', 'verre-documents.css', 'verre-typo.css', 'verre-sobre.css'])
      for (const r of regles(lire(f)).filter((x) => /tuile|chiffre/.test(x.prelude) && !x.prelude.startsWith('@')))
        for (const s of selecteurs(r.prelude)) expect(s, `${f} ${s}`).toMatch(/^html\[data-style='verre'\]/);
  });
});
