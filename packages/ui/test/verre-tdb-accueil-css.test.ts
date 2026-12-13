/* Tableau de bord du style « Verre », demande du RSSI du 13/12/2026 (« un peu tassé et gros pour le haut ; les couleurs
   des carrés c'est pas très joli ; en bas à gauche le transparent c'est bien mais ça manque d'un petit truc ») : bandeau
   des flux moins haut et aéré, teintes d'alerte adoucies, grille des risques transparente aux cases chiffrées mises en
   valeur, cases du plan d'action en verre teinté. Règles de verre-bureau.css, limitées au style « Verre ». */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrast } from '../src/tokens.ts';

const sansCommentaires = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '');
const css = sansCommentaires(readFileSync(new URL('../src/verre-bureau.css', import.meta.url), 'utf8'));
const PORTEE = "html[data-style='verre'][data-mantine-color-scheme]";
const CLAIR = "html[data-style='verre'][data-mantine-color-scheme='light']";

/** Corps du bloc qui suit exactement ce préambule (accolades imbriquées comprises). */
function bloc(prelude: string, depuis = 0): string {
  const normal = (t: string) => t.replace(/\s+/g, ' ');
  const texte = normal(css);
  const i = texte.indexOf(normal(prelude) + ' {', depuis);
  expect(i, prelude).toBeGreaterThanOrEqual(0);
  const ouvre = texte.indexOf('{', i + prelude.length);
  let profondeur = 0,
    j = ouvre;
  for (; j < texte.length; j++) {
    if (texte[j] === '{') profondeur++;
    else if (texte[j] === '}' && --profondeur === 0) break;
  }
  return texte.slice(ouvre + 1, j);
}
const valeur = (corps: string, prop: string) =>
  new RegExp(`(?:^|[;{\\s])${prop.replace(/[-]/g, '\\-')}:\\s*([^;{}]+);`).exec(corps)?.[1]?.trim() ?? '';
const rem = (v: string) => [...v.matchAll(/([\d.]+)rem/g)].map((m) => Number(m[1]));

describe('bandeau des flux : moins haut, objets réduits, de l’air avant la liste', () => {
  const flux = bloc(`${PORTEE} .tdb .tdb-grille .flux-pilotage`);

  it('hauteur plafonnée sous l’ancienne (26 rem), écart entre le dessin et la liste, liste séparée par un filet', () => {
    const haut = valeur(flux, 'min-height');
    expect(haut).toMatch(/^clamp\(/);
    expect(Math.max(...rem(haut))).toBeLessThanOrEqual(17);
    expect(valeur(flux, 'column-gap')).toMatch(/^clamp\(/);
    expect(flux).toMatch(/\.flux-comptes \{[^}]*border-left: 1px solid var\(--vb-bord\);/);
  });

  it('teintes de sens adoucies, lues dans des jetons, en sombre comme en clair', () => {
    expect(flux).toMatch(/\[data-flux='alerte'\] \{ color: var\(--tdbv-alerte-douce\); \}/);
    expect(flux).toMatch(/\[data-flux='ok'\] \{ color: var\(--flux-ok\); \}/);
    expect(flux).toMatch(/\[data-flux='inconnu'\] \{ color: var\(--flux-inconnu\); \}/);
    // Les anciennes teintes saturées ont disparu de la feuille.
    for (const ancien of ['#ff8291', '#42ebbd', '#b02747', '#00765c']) expect(css).not.toContain(ancien);
    const clair = bloc(`${CLAIR} .tdb .tdb-grille .flux-pilotage`);
    expect(valeur(clair, '--flux-ok')).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('impulsion animée seulement sans réduction de mouvement', () => {
    expect(flux).toMatch(
      /@media \(prefers-reduced-motion: no-preference\) \{ \.flux-impulsion \{ animation: flux-pilotage 3s linear infinite; \} \}/,
    );
  });
});

describe('teinte d’alerte adoucie : lisible en chiffre sur le fond de la page', () => {
  it('sombre et clair : 4,5:1 au moins', () => {
    const sombre = valeur(bloc(`${PORTEE} .tdb`), '--tdbv-alerte-douce');
    const clair = valeur(bloc(`${CLAIR} .tdb`), '--tdbv-alerte-douce');
    for (const fond of ['#080e49', '#102966', '#153c84'])
      expect(contrast(sombre, fond), fond).toBeGreaterThanOrEqual(4.5);
    for (const fond of ['#ffffff', '#eef0f6']) expect(contrast(clair, fond), fond).toBeGreaterThanOrEqual(4.5);
  });
});

describe('grille « Niveau de risque » : transparence gardée, cases chiffrées mises en valeur', () => {
  it('case vide : voile très léger de la teinte de son niveau, liseré discret', () => {
    const vide = bloc(`${PORTEE} .tdb .tdbv-grille .tdbv-case--vide`);
    const fond = /var\(--risque-teinte, [^)]+\)\) (\d+)%/.exec(valeur(vide, 'background'));
    expect(Number(fond?.[1])).toBeGreaterThan(0);
    expect(Number(fond?.[1])).toBeLessThanOrEqual(15);
    expect(valeur(vide, 'box-shadow')).toMatch(/^inset 0 0 0 1px color-mix\(in srgb, var\(--risque-teinte/);
  });

  it('case chiffrée : liseré lumineux et halo de sa teinte, fond de la rampe inchangé, halo du focus conservé', () => {
    const pleine = bloc(`${PORTEE} .tdb .tdbv-grille .tdbv-case-boite > .tdbv-case`);
    expect(valeur(pleine, 'background')).toBe('');
    const ombre = valeur(pleine, 'box-shadow');
    expect(ombre).toContain('inset 0 0 0 1px color-mix(in srgb, var(--risque-teinte');
    expect(ombre).toMatch(/0 0 0\.75rem -0\.125rem color-mix\(in srgb, var\(--risque-teinte/);
    expect(
      valeur(
        bloc(`${PORTEE} .tdb .tdbv-grille .tdbv-case-boite > .tdbv-cible:is(:hover, :focus-visible)`),
        'box-shadow',
      ),
    ).toBe('var(--tdbv-halo)');
  });

  it('légendes d’axes dans la couleur secondaire', () => {
    expect(valeur(bloc(`${PORTEE} .tdb .tdbv--risques .tdbv-axes`), 'color')).toBe('var(--verre-secondaire)');
  });
});

describe('plan d’action : cases de verre teinté, légende à pastilles, priorité en contour or', () => {
  const P = `${PORTEE} .tdb .tdbv--actions`;

  it('teintes des chiffres de la légende (jetons de la charte), rouge d’alerte adouci', () => {
    const t = bloc(P);
    expect(valeur(t, '--tdbv-act-afaire')).toBe('var(--verre-bleu)');
    expect(valeur(t, '--tdbv-act-encours')).toBe('var(--verre-violet)');
    expect(valeur(t, '--tdbv-act-planifiee')).toBe('var(--verre-secondaire)');
    expect(valeur(t, '--tdbv-act-terminee')).toBe('var(--verre-vert)');
    expect(valeur(t, '--tdbv-t-retard')).toBe('var(--tdbv-alerte-douce)');
    expect(valeur(bloc(`${P} :is(.tdbv-action--retard, [data-temoin='retard'])`), '--carre')).toBe(
      'var(--tdbv-alerte-douce)',
    );
  });

  it('cases plus fines à pas régulier, arrondies, fond translucide et liseré de leur teinte', () => {
    const grille = bloc(`${P} .tdbv-cases`);
    expect(valeur(grille, 'grid-template-columns')).toBe('repeat(auto-fill, 1rem)');
    const carre = bloc(`${P} .tdbv-carre, ${P} [data-temoin] > dt::before`);
    expect(valeur(carre, 'background')).toMatch(/^color-mix\(in srgb, var\(--carre\) \d+%, transparent\)$/);
    expect(valeur(carre, 'box-shadow')).toContain('inset 0 0 0 1px color-mix(in srgb, var(--carre)');
    expect(valeur(carre, 'border-radius')).toBe('0.3125rem');
  });

  it('priorité : contour or détaché de la case, scintillement doux coupé sous réduction de mouvement', () => {
    const prio = bloc(`${P} .tdbv-carre.tdbv-action--prioritaire`);
    expect(valeur(prio, 'outline')).toBe('1.5px solid var(--tdbv-or-fixe)');
    expect(valeur(prio, 'outline-offset')).toBe('0.125rem');
    expect(valeur(prio, 'animation')).toBe('none');
    expect(css.replace(/\s+/g, ' ')).toContain(
      `@media (prefers-reduced-motion: no-preference) { ${P} .tdbv-carre.tdbv-action--prioritaire { animation: tdbv-or-doux`,
    );
    expect(css).toMatch(/@keyframes tdbv-or-doux \{/);
  });

  it('focus et survol : le halo de la charte reste visible sur les cases', () => {
    expect(valeur(bloc(`${P} .tdbv-carre.tdbv-cible:is(:hover, :focus-visible)`), 'box-shadow')).toBe(
      'var(--tdbv-halo)',
    );
  });

  it('pastille de légende dessinée par la feuille (aucun style en ligne)', () => {
    const p = bloc(
      `${P} [data-temoin] > dt::before`,
      css.replace(/\s+/g, ' ').lastIndexOf(`${P} [data-temoin] > dt::before {`),
    );
    expect(valeur(p, 'content')).toBe("''");
    expect(valeur(p, 'width')).toBe('0.625rem');
  });
});
