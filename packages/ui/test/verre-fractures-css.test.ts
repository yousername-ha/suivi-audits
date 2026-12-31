/* Fractures visibles du style « Verre » (critique du 08/12/2026, P1 décidée par le RSSI) : règles de mise en page ajoutées
   à verre-typo.css (portée du style « Verre », modes clair et sombre), surtitre de famille coloré dans les deux modes
   (F14, contrastes calculés depuis les jetons de verre.css) et liste défilante qui ne cache plus une ligne sans indice
   (F11, liste-defilante.tsx). */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { hauteurListe, resteASuivre, SEUIL_DEPASSEMENT_LISTE } from '../src/liste-defilante.tsx';
import { contrast } from '../src/tokens.ts';

const lire = (f: string) =>
  readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const PORTEE = "html[data-style='verre'][data-mantine-color-scheme]";
const typo = lire('verre-typo.css');
const clair = lire('verre-clair.css');
const verre = lire('verre.css');

interface Regle {
  prelude: string;
  corps: string;
  contexte: string[];
}
/** Règles d'une feuille, @media ouverts (accolades équilibrées). */
function regles(texte: string, contexte: string[] = []): Regle[] {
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
    const prelude = texte.slice(i, ouvre).trim().replace(/\s+/g, ' ');
    const bloc = texte.slice(ouvre + 1, j);
    if (/^@(media|container|supports)\b/.test(prelude)) out.push(...regles(bloc, [...contexte, prelude]));
    else out.push({ prelude, corps: bloc, contexte });
    i = j + 1;
  }
  return out;
}
const toutes = regles(typo);
/** Corps de la règle dont le prélude est exactement celui-ci (espaces normalisés). */
const regle = (prelude: string) => toutes.find((r) => r.prelude === prelude.replace(/\s+/g, ' '));
const valeur = (corps: string | undefined, p: string) =>
  new RegExp(`(?:^|[;{\\s])${p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}:\\s*([^;]+);`).exec(corps ?? '')?.[1]?.trim();

describe('F8 : calendrier des plans', () => {
  it('table fixe, colonne « Plan » de 9 rem et douze mois égaux', () => {
    const table = regle(`${PORTEE} .plan-calendrier:not(#_)`);
    expect(valeur(table?.corps, 'table-layout')).toBe('fixed');
    expect(valeur(table?.corps, 'inline-size')).toBe('100%');
    expect(valeur(regle(`${PORTEE} .plan-calendrier :is(th, td):first-child:not(#_)`)?.corps, 'inline-size')).toBe(
      '9rem',
    );
  });

  it('pastille sur deux lignes au plus, points de suspension, sans rognage des jambages', () => {
    const r = regle(`${PORTEE} .plan-calendrier :is(span.plan-pastille, .plan-pastille .mantine-Button-label):not(#_)`);
    expect(valeur(r?.corps, '-webkit-line-clamp')).toBe('2');
    expect(valeur(r?.corps, 'line-clamp')).toBe('2');
    expect(valeur(r?.corps, 'display')).toBe('-webkit-box');
    expect(valeur(r?.corps, 'overflow')).toBe('hidden');
    expect(valeur(r?.corps, 'text-box')).toBe('normal');
    expect(valeur(r?.corps, 'hyphens')).toBe('auto');
    const pastille = regle(`${PORTEE} .plan-calendrier .plan-pastille:not(#_)`);
    expect(valeur(pastille?.corps, 'white-space')).toBe('normal');
    expect(valeur(pastille?.corps, 'block-size')).toBe('auto');
  });
});

describe('F9 : cases du résumé des cartes de périmètre', () => {
  it('aucun mot coupé : ni coupure arbitraire ni césure', () => {
    const r = regle(`${PORTEE} .perimetre-resume :is(dt, small):not(#_)`);
    expect(valeur(r?.corps, 'overflow-wrap')).toBe('normal');
    expect(valeur(r?.corps, 'word-break')).toBe('normal');
    expect(valeur(r?.corps, 'hyphens')).toBe('none');
  });
});

describe('F10 : cartographie', () => {
  it('panneau limité à la hauteur de la carte (écran large), plein écran compris', () => {
    const r = regle(`${PORTEE} .carte-grille > .carte-panneau:not(#_)`);
    expect(r?.contexte).toEqual(['@media (min-width: 56.25em)']);
    expect(valeur(r?.corps, 'max-block-size')).toBe('var(--carte-hauteur)');
    expect(valeur(r?.corps, 'overflow-y')).toBe('auto');
    const plein = regle(`${PORTEE} .carte-plein-ecran .carte-grille > .carte-panneau:not(#_)`);
    expect(valeur(plein?.corps, 'max-block-size')).toBe('var(--carte-hauteur-plein-ecran)');
  });

  it('aperçu plus petit que celui de la charte commune (11,25 × 7,5 rem)', () => {
    const r = regle(`${PORTEE} .carte-zone .carte-mini:not(#_)`);
    expect(parseFloat(valeur(r?.corps, 'inline-size') ?? '')).toBeLessThan(11.25);
    expect(parseFloat(valeur(r?.corps, 'block-size') ?? '')).toBeLessThan(7.5);
  });
});

describe('F11 : listes à hauteur limitée', () => {
  it('faible dépassement : hauteur non limitée ; sinon la hauteur disponible', () => {
    expect(SEUIL_DEPASSEMENT_LISTE).toBe(120);
    expect(hauteurListe(409, 378)).toBe('none');
    expect(hauteurListe(378 + 119, 378)).toBe('none');
    expect(hauteurListe(378 + 120, 378)).toBe('378px');
    expect(hauteurListe(1409, 730)).toBe('730px');
    expect(hauteurListe(200, 378)).toBe('none');
  });

  it('suite à voir tant que le bas de la liste n’est pas atteint', () => {
    expect(resteASuivre({ scrollHeight: 1409, clientHeight: 730, scrollTop: 0 })).toBe(true);
    expect(resteASuivre({ scrollHeight: 1409, clientHeight: 730, scrollTop: 677 })).toBe(true);
    expect(resteASuivre({ scrollHeight: 1409, clientHeight: 730, scrollTop: 678 })).toBe(false);
    expect(resteASuivre({ scrollHeight: 409, clientHeight: 409, scrollTop: 0 })).toBe(false);
  });

  it('indice visuel : le bas du cadre s’estompe tant que la liste continue (style « Verre »)', () => {
    const r = regle(`${PORTEE} [data-liste-fiches][data-suite]:has([data-fiche-ouvrable]):not(#_)`);
    expect(valeur(r?.corps, 'mask-image')).toMatch(
      /^linear-gradient\(to bottom, black calc\(100% - 3rem\), transparent\)$/,
    );
    expect(valeur(r?.corps, '-webkit-mask-image')).toBe(valeur(r?.corps, 'mask-image'));
  });
});

describe('F12 et F13 : pastilles et champs sur une ligne', () => {
  it('registre des incidents : référence et pastilles sans retour à la ligne', () => {
    const r = regle(
      `${PORTEE} :is(.incident-ref, .incident-pastille, .incident-pastille .mantine-Badge-label):not(#_)`,
    );
    expect(valeur(r?.corps, 'white-space')).toBe('nowrap');
  });

  it('veille réglementaire : fréquence à la largeur de son plus long libellé, état sur une ligne', () => {
    const veille = `${PORTEE} .app-main[data-module='veille-reglementaire']`;
    expect(valeur(regle(`${veille} .champ-frequence:not(#_)`)?.corps, 'inline-size')).toBe('max-content');
    expect(valeur(regle(`${veille} .champ-frequence select:not(#_)`)?.corps, 'inline-size')).toBe('auto');
    expect(
      valeur(
        regle(
          `${veille} :is(.veille-etat-source .mantine-Badge-root, .veille-etat-source .mantine-Badge-label):not(#_)`,
        )?.corps,
        'white-space',
      ),
    ).toBe('nowrap');
  });
});

describe('F14 : surtitre de famille coloré en clair comme en sombre', () => {
  const FAMILLES = {
    organisation: 'vert',
    pilotage: 'bleu',
    risques: 'ambre',
    conformite: 'sarcelle',
    actions: 'orange',
    resilience: 'rose',
    documents: 'jaune',
  } as const;
  /** Jeton d'un bloc de jetons de verre.css (premier bloc dont le prélude est exactement celui-ci). */
  const jeton = (prelude: string, nom: string) => {
    const bloc = regles(verre).find((r) => r.prelude === prelude && r.contexte.length === 0)?.corps ?? '';
    return new RegExp(`--${nom}:\\s*(#[0-9a-f]{6});`).exec(bloc)?.[1] ?? '';
  };
  const SOMBRE = "html[data-style='verre']";
  const CLAIR = "html[data-style='verre'][data-mantine-color-scheme='light']";

  it('verre-clair.css ne neutralise plus aucun surtitre de famille', () => {
    expect(clair).not.toMatch(/data-famille[^{]*::before/);
  });

  it('une teinte par famille, la même règle pour les deux modes', () => {
    for (const [famille, teinte] of Object.entries(FAMILLES))
      expect(valeur(regle(`${PORTEE} .app-main[data-famille='${famille}']::before`)?.corps, 'color'), famille).toBe(
        `var(--verre-${teinte})`,
      );
  });

  it('chaque teinte à 4,5:1 au moins sur le fond de page, en clair et en sombre', () => {
    const fondClair = jeton(CLAIR, 'verre-fond-page');
    const fondSombre = jeton(SOMBRE, 'verre-fond-page');
    expect([fondClair, fondSombre]).toEqual(['#eef0f6', '#080e49']);
    for (const [famille, teinte] of Object.entries(FAMILLES)) {
      const enClair = jeton(CLAIR, `verre-${teinte}`);
      const enSombre = jeton(SOMBRE, `verre-${teinte}`);
      expect(contrast(enClair, fondClair), `${famille} en clair (${enClair})`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(enSombre, fondSombre), `${famille} en sombre (${enSombre})`).toBeGreaterThanOrEqual(4.5);
    }
  });
});
