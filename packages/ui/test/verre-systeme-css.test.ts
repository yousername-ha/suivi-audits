/* Cohérence du système visuel du style « Verre » (critique Verre du 11/12/2026, lot S) : la feuille verre-systeme.css ne
   touche que le style « Verre » (chaque sélecteur commence par html[data-style='verre'][data-mantine-color-scheme], sans
   valeur ou limité au mode clair, le sombre s'écrivant :not([data-mantine-color-scheme='light']) comme le constat F5),
   sans px ni rem, et porte les correctifs F28 (généralisé à toute l'application), F39 (compteurs), F41 (violet réservé à
   l'interaction), F43 (hiérarchie des boutons), F44 (un modèle de tableau) et F75 (contrastes). Ses couleurs codées sont
   celles de VERRE_SYSTEME (tokens.ts), vérifiées par COUPLES_CONTRASTE (contraste.test.ts). */
import { readFileSync } from 'node:fs';
import { DEFAULT_THEME } from '@mantine/core';
import { describe, expect, it } from 'vitest';
import { theme } from '../src/theme.ts';
import { COUPLES_CONTRASTE, ENCRE, VERRE_SYSTEME, VERT, VIOLET } from '../src/tokens.ts';

const brut = (f: string) => readFileSync(new URL(f, import.meta.url), 'utf8');
const sansCommentaires = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '');
const css = sansCommentaires(brut('../src/verre-systeme.css'));
const verre = sansCommentaires(brut('../src/verre.css'));
const PORTEE = "html[data-style='verre'][data-mantine-color-scheme]";
const CLAIR = "html[data-style='verre'][data-mantine-color-scheme='light']";
const SOMBRE = `${PORTEE}:not([data-mantine-color-scheme='light'])`;

interface Regle {
  prelude: string;
  corps: string;
}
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
  return out.map((s) => s.replace(/\s+/g, ' ').replace(/\( /g, '(').replace(/ \)/g, ')'));
}
const liste = regles(css);
const tous = liste.flatMap((r) => selecteurs(r.prelude));
/** Corps des règles dont un sélecteur est exactement `sel`. */
const corps = (sel: string) =>
  liste
    .filter((r) => selecteurs(r.prelude).includes(sel))
    .map((r) => r.corps)
    .join('\n');
/** Corps des règles dont un sélecteur contient `morceau`. */
const corpsDe = (morceau: string) =>
  liste
    .filter((r) => selecteurs(r.prelude).some((s) => s.includes(morceau)))
    .map((r) => r.corps)
    .join('\n');

describe('verre-systeme.css : limitée au style « Verre »', () => {
  it('chaque sélecteur commence par la portée du style « Verre » (deux modes, clair, ou sombre écrit sans valeur)', () => {
    expect(liste.length).toBeGreaterThan(20);
    for (const s of tous) expect(s.startsWith(PORTEE) || s.startsWith(CLAIR), s).toBe(true);
    expect(css).not.toContain("[data-mantine-color-scheme='dark']");
    expect(css).not.toMatch(/:root\b/);
    expect(css).not.toContain('!important');
    expect(css).not.toContain('@import');
  });

  it('ni px ni rem : jetons de la charte et du verre, em et mots clés', () => {
    expect(css).not.toMatch(/\d(px|rem)\b/);
  });

  it('seules couleurs codées : celles de VERRE_SYSTEME', () => {
    const hex = [...css.matchAll(/#[0-9a-f]{3,8}\b/gi)].map((m) => m[0].toLowerCase());
    const permis = [VERRE_SYSTEME.clair.rouge, VERRE_SYSTEME.clair.orange, VERRE_SYSTEME.sombre.rouge].map((c) =>
      c.toLowerCase(),
    );
    expect(hex.length).toBeGreaterThan(0);
    for (const h of hex) expect(permis, h).toContain(h);
  });

  it('exportée par la charte et chargée après le mode clair, avant la gouvernance, la lisibilité et la typographie', () => {
    const pkg = JSON.parse(brut('../package.json')) as { exports: Record<string, string> };
    expect(pkg.exports['./verre-systeme.css']).toBe('./src/verre-systeme.css');
    const main = brut('../../../apps/web/src/main.tsx');
    const feuilles = [...main.matchAll(/^import '@suivi\/ui\/([\w-]+\.css)';/gm)].map((m) => m[1]);
    const rang = feuilles.indexOf('verre-systeme.css');
    expect(feuilles.slice(rang - 1)).toEqual([
      'verre-clair.css',
      'verre-systeme.css',
      'verre-gouvernance.css',
      'verre-lisibilite.css',
      'verre-bureau.css',
      'verre-typo.css',
    ]);
  });
});

describe('F28 généralisé : variantes « light » colorées en sombre, dans toute l’application', () => {
  const racine = corps(SOMBRE);

  it('nuances de chaque teinte, posée sur <html> en sombre (plus seulement les pastilles des Vulnérabilités)', () => {
    for (const k of Object.keys(VERRE_SYSTEME.pastillesSombre))
      expect(racine, k).toContain(
        `--mantine-color-${k}-light-color: var(--mantine-color-${k}-${['indigo', 'encre'].includes(k) ? 2 : 3});`,
      );
    // Le gris neutre reste neutre.
    expect(racine).not.toContain('--mantine-color-gray-light-color');
  });

  it('les nuances vérifiées par COUPLES_CONTRASTE sont celles du thème', () => {
    const p = VERRE_SYSTEME.pastillesSombre;
    const defaut = DEFAULT_THEME.colors;
    for (const k of [
      'red',
      'pink',
      'grape',
      'indigo',
      'blue',
      'cyan',
      'teal',
      'green',
      'lime',
      'yellow',
      'orange',
    ] as const)
      expect(p[k].toLowerCase(), k).toBe(defaut[k][k === 'indigo' ? 2 : 3].toLowerCase());
    expect(theme.colors?.violet?.[3]).toBe(VIOLET[3]);
    expect(theme.colors?.suivi?.[3]).toBe(VERT[3]);
    expect(theme.colors?.encre?.[2]).toBe(ENCRE[2]);
    expect([p.violet, p.suivi, p.encre]).toEqual([VIOLET[3], VERT[3], ENCRE[2]]);
  });

  it('chaque pastille légère est vérifiée en sombre (deux surfaces) et en clair', () => {
    for (const k of Object.keys(VERRE_SYSTEME.pastillesSombre)) {
      expect(COUPLES_CONTRASTE.some((c) => c.nom === `Verre sombre : pastille ${k} sur surface`)).toBe(true);
      expect(COUPLES_CONTRASTE.some((c) => c.nom === `Verre sombre : pastille ${k} sur fenêtre teintée`)).toBe(true);
    }
    for (const k of ['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'violet', 'suivi', 'gris', 'encre'])
      expect(COUPLES_CONTRASTE.some((c) => c.nom === `Verre clair : pastille ${k}`)).toBe(true);
  });

  it('F75 : fond des pastilles légères mêlé à la surface opaque du verre (16 %, 10 % en clair), surfaces de verre.css', () => {
    expect(corps(`${PORTEE} .mantine-Badge-root[data-variant='light']`)).toContain(
      'background: color-mix(in srgb, var(--badge-color, currentColor) 16%, var(--verre-surface-opaque));',
    );
    expect(corps(`${CLAIR} .mantine-Badge-root[data-variant='light']`)).toContain(
      'background: color-mix(in srgb, var(--badge-color, currentColor) 10%, var(--verre-surface-opaque));',
    );
    expect(verre).toContain(`--verre-surface-opaque: ${VERRE_SYSTEME.sombre.surface.toLowerCase()};`);
    expect(verre).toContain(`--verre-surface-opaque: ${VERRE_SYSTEME.clair.surface.toLowerCase()};`);
    expect(verre).toContain(`--verre-surface-opaque: ${VERRE_SYSTEME.sombre.surfaceFenetre.toLowerCase()};`);
  });
});

describe('F41 : violet réservé à l’interaction', () => {
  it('puces d’état : succès en vert, information en bleu', () => {
    const succes = corps(`${PORTEE} .mantine-Badge-root[data-etat='succes']`);
    for (const v of ['light', 'light-color', 'filled', 'outline'])
      expect(succes).toContain(`--mantine-color-suivi-${v}: var(--mantine-color-green-${v});`);
    const info = corps(`${PORTEE} .mantine-Badge-root[data-etat='info']`);
    for (const v of ['light', 'light-color', 'filled', 'outline'])
      expect(info).toContain(`--mantine-color-violet-${v}: var(--mantine-color-blue-${v});`);
  });

  it('pastilles sans couleur propre en gris neutre, les puces d’état exceptées', () => {
    const neutre = corps(`${PORTEE} .mantine-Badge-root:not([data-etat])[style*='--mantine-color-suivi-']`);
    expect(neutre).toContain('--mantine-color-suivi-light: var(--mantine-color-gray-light);');
    expect(neutre).toContain('--mantine-color-suivi-light-color: var(--mantine-color-gray-light-color);');
  });

  it('calendrier des plans : pastille dans la teinte de son état ; compteur « en cours » des risques en bleu', () => {
    expect(corps(`${PORTEE} .plan-calendrier .plan-pastille`)).toContain('color: var(--plan-ton);');
    expect(corps(`${PORTEE} .plan-calendrier .plan-pastille.plan-pastille-ok`)).toContain(
      '--plan-ton: var(--verre-vert);',
    );
    expect(corps(`${PORTEE} .plan-calendrier .plan-pastille.plan-pastille-mid`)).toContain(
      '--plan-ton: var(--verre-bleu);',
    );
    expect(corps(`${PORTEE} .plan-calendrier .plan-pastille.plan-pastille-hi`)).toContain(
      '--plan-ton: var(--verre-orange);',
    );
    expect(corps(`${PORTEE} .plan-calendrier .plan-pastille.plan-pastille-bad`)).toContain(
      '--plan-ton: var(--verre-rouge);',
    );
    expect(corps(`${PORTEE} .ris-compteurs > li[data-ton='avance'] b`)).toContain('color: var(--verre-bleu);');
    expect(corpsDe('plan-pastille')).not.toContain('violet');
  });
});

describe('F39 : une seule forme de compteur', () => {
  it('compteur commun, puces de filtre, filtres rapides des indicateurs et bouton « Filtres » : même pastille', () => {
    const sel = `${PORTEE} :is(.compteur, .liste-puce__nombre, .objectifs-filtre-nombre, .mantine-Badge-root.filtres-compteur):not(#_)`;
    expect(tous).toContain(sel);
    const c = corps(sel);
    expect(c).toContain('border-radius: 999em;');
    expect(c).toContain('font-variant-numeric: tabular-nums;');
    expect(c).toContain('font-size: var(--verre-texte-min);');
    expect(c).toContain('opacity: 1;');
  });
});

describe('F43 : un bouton plein violet pour l’action principale', () => {
  it('commandes secondaires des pages en gélule « default », à spécificité basse', () => {
    const sel = `${PORTEE} :where(.app-main) :where(.mantine-Button-root.commande-neon:not([aria-pressed='true'], [aria-current])):is([data-variant='outline'], [data-variant='light'])`;
    expect(tous).toContain(sel);
    expect(corps(sel)).toContain('background: var(--verre-gelule-fond);');
  });

  it('un bouton enfoncé ou courant garde le dessin de son écran (choix de fiche du contexte, bascules)', () => {
    const sel = tous.find((x) => x.includes('commande-neon') && x.includes(':where(.app-main)'));
    expect(sel).toBeDefined();
    expect(sel).toContain(":not([aria-pressed='true'], [aria-current])");
  });

  it('premier bouton d’ajout de la boîte d’outils : plein violet du verre', () => {
    const c = corps(
      `${PORTEE} .barre-outils__ajout > .mantine-Button-root.commande-neon:first-child:not(:disabled, [data-disabled])`,
    );
    expect(c).toContain('background: var(--verre-primaire);');
    expect(c).toContain('border-color: var(--verre-primaire-bord);');
  });

  it('aucune règle de fenêtre : le pied [Annuler] [Enregistrer] reste celui de PiedFenetre', () => {
    for (const s of tous.filter((x) => x.includes('Button'))) expect(s).not.toMatch(/Modal|Drawer/);
  });
});

describe('F44 : un seul modèle de tableau', () => {
  const tableaux = tous.filter((s) => s.includes('.mantine-Table-table:not('));

  it('pages et fenêtres, grilles et tableaux dessinés exclus', () => {
    expect(tableaux.length).toBe(3);
    for (const s of tableaux) {
      expect(s).toContain(':where(.app-main, .mantine-Modal-body, .mantine-Drawer-body)');
      for (const exclu of ['.plan-calendrier', '.matrix', '.matrice-risques', '.tdb-tableau', '.tableau-empilable'])
        expect(s, exclu).toContain(exclu);
    }
  });

  it('marges des cellules et hauteur de ligne de la densité choisie', () => {
    const cellules = corpsDe(':is(.mantine-Table-th, .mantine-Table-td):not(#_)');
    expect(cellules).toContain('padding-block: var(--suivi-cellule-py);');
    expect(cellules).toContain('padding-inline: var(--mantine-spacing-sm);');
    expect(corpsDe('> .mantine-Table-tr:not(#_)')).toContain('block-size: var(--suivi-ligne-h);');
  });

  it('filets, zébrure et survol du verre aussi en clair', () => {
    const c = corps(`${CLAIR} .mantine-Table-table`);
    expect(c).toContain('--table-border-color: var(--verre-ligne-trait);');
    expect(c).toContain('--table-hover-color:');
  });
});

describe('F75 : contrastes d’au moins 4,5:1', () => {
  it('accents rouge et orange plus foncés en clair, rouge plus clair en sombre : valeurs de VERRE_SYSTEME', () => {
    const clair = corps(CLAIR);
    expect(clair).toContain(`--carte-rouge-accent: ${VERRE_SYSTEME.clair.rouge.toLowerCase()};`);
    expect(clair).toContain(`--carte-orange-accent: ${VERRE_SYSTEME.clair.orange.toLowerCase()};`);
    expect(corps(`${CLAIR} .ac-kicker`)).toContain(`color: ${VERRE_SYSTEME.clair.rouge.toLowerCase()};`);
    expect(corps(SOMBRE)).toContain(`--carte-rouge-accent: ${VERRE_SYSTEME.sombre.rouge.toLowerCase()};`);
  });

  it('textes indicatifs en clair : le gris discret du verre (vérifié par COUPLES_CONTRASTE)', () => {
    expect(corps(CLAIR)).toContain('--mantine-color-placeholder: var(--verre-discret);');
    const bloc = verre.slice(verre.indexOf("html[data-style='verre'][data-mantine-color-scheme='light'] {"));
    expect(bloc).toContain(`--verre-discret: ${VERRE_SYSTEME.clair.texteIndicatif.toLowerCase()};`);
  });

  it('étapes du parcours ISO en clair : teinte foncée des variantes légères', () => {
    for (const [branche, teinte] of [
      ['cadrer', 'teal'],
      ['maitriser', 'yellow'],
      ['evaluer', 'blue'],
      ['hds', 'violet'],
    ])
      expect(corps(`${CLAIR} [data-branche='${branche}']`)).toContain(
        `--teinte-texte: var(--mantine-color-${teinte}-light-color);`,
      );
  });

  it('numéros des parties d’une fiche longue en pleine opacité', () => {
    expect(corps(`${PORTEE} .fiche-mini-menu > button > span[aria-hidden='true']`)).toContain('opacity: 1;');
  });
});
