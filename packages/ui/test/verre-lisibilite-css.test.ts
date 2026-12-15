/* Lisibilité et sobriété du style « Verre » (critique Impeccable du 05/12/2026) : la feuille verre-lisibilite.css ne touche
   que le style « Verre » (chaque sélecteur commence par html[data-style='verre'][data-mantine-color-scheme]) ; les couleurs
   de la dalle « Niveau de risque » sont celles de la rampe graduée (rampe-niveaux.ts, constat F3), avec le texte choisi pour
   chaque case ; aucune taille de texte en dessous de 13 px (constat F20) ; zones des incidents par mois (constat F44). Sur
   le modèle de verre-clair-css.test.ts. La teinte « Nuit technique » est retirée (décision du RSSI du 06/12/2026) : les
   tests qui la vérifiaient (constat F43, bords des champs, textes secondaires, halo de focus) vérifient désormais son
   absence. */
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BLANC_RAMPE, couleurRampe, ENCRE_RAMPE } from '../src/rampe-niveaux.ts';
import { contrast } from '../src/tokens.ts';

const lire = (f: string) =>
  readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const css = lire('verre-lisibilite.css');
const PORTEE = "html[data-style='verre'][data-mantine-color-scheme]";
const CLAIR = "html[data-style='verre'][data-mantine-color-scheme='light']";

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
/** Corps de la règle dont l'unique sélecteur (blancs normalisés) vaut exactement `selecteur`. */
const corps = (selecteur: string) =>
  liste.find((r) => selecteurs(r.prelude).length === 1 && selecteurs(r.prelude)[0] === selecteur)?.corps ?? '';
const valeur = (bloc: string, propriete: string) =>
  new RegExp(`(?:^|;|\\s)${propriete}:\\s*([^;]+);`).exec(bloc)?.[1]?.trim() ?? '';

const TEINTES_DALLE = ['#5eaf88', '#e3c779', '#da905e', '#c85c5c'];

describe('verre-lisibilite.css : limitée au style « Verre »', () => {
  it('chaque sélecteur commence par la portée du style « Verre » ; ni @import, ni :root, ni !important', () => {
    expect(liste.length).toBeGreaterThan(20);
    for (const r of liste) {
      expect(r.prelude.startsWith('@'), r.prelude).toBe(false);
      // Portée commune, éventuellement restreinte au mode clair ; plus aucune teinte (Nuit technique retirée).
      for (const s of selecteurs(r.prelude)) {
        expect(s.startsWith(PORTEE) || s.startsWith(CLAIR), s).toBe(true);
        expect(s, s).not.toContain('data-teinte');
      }
    }
    expect(css).not.toMatch(/:root\b/);
    expect(css).not.toContain('!important');
  });

  it('chargée après toutes les autres feuilles et exportée par la charte', () => {
    const pkg = readFileSync(new URL('../package.json', import.meta.url), 'utf8');
    expect(pkg).toContain('"./verre-lisibilite.css": "./src/verre-lisibilite.css"');
  });
});

describe('dalle « Niveau de risque » : rampe graduée (constat F3)', () => {
  for (const mode of ['sombre', 'clair'] as const)
    it(`${mode} : les quatre crans sont ceux de la rampe, texte lisible sur chaque case`, () => {
      const portee = PORTEE;
      const bloc = corps(`${portee} .tdb`);
      const crans = TEINTES_DALLE.map((_, k) => couleurRampe('#808080', k, 4, mode));
      expect(crans.map((c) => c.fond)).toEqual(TEINTES_DALLE);
      expect([0, 1, 2].map((k) => couleurRampe('#808080', k, 3, mode).fond)).toEqual([
        TEINTES_DALLE[0],
        TEINTES_DALLE[1],
        TEINTES_DALLE[3],
      ]);
      crans.forEach((c, k) => expect(valeur(bloc, `--tdbv-chaleur-${k}`), `cran ${k}`).toBe(c.fond));
      const alpha = Number(valeur(corps(PORTEE), '--risque-opacite'));
      expect(alpha).toBeGreaterThan(0);
      expect(alpha).toBeLessThan(1);
      const theme = mode === 'clair' ? CLAIR : PORTEE;
      const couleurTexte = (selecteur: string) =>
        valeur(liste.find((r) => selecteurs(r.prelude).includes(theme + ' ' + selecteur))?.corps ?? '', 'color');
      const texte = couleurTexte('.tdb .tdbv-case');
      expect(texte).toBe(mode === 'clair' ? ENCRE_RAMPE : BLANC_RAMPE);
      expect(couleurTexte('.matrice-cellule[data-rampe]')).toBe(texte);
      for (const fond of mode === 'clair' ? ['#ffffff', '#dfe8ea'] : ['#102966', '#153c84', '#103163']) {
        for (const teinte of TEINTES_DALLE) {
          const rgb = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);
          const rendu =
            '#' +
            [1, 3, 5]
              .map((i) =>
                Math.round(rgb(teinte, i) * alpha + rgb(fond, i) * (1 - alpha))
                  .toString(16)
                  .padStart(2, '0'),
              )
              .join('');
          expect(contrast(rendu, texte)).toBeGreaterThanOrEqual(4.5);
        }
      }
      for (let k = 1; k < 4; k++)
        expect(contrast(crans[k]!.fond, crans[k - 1]!.fond), `crans ${k - 1} et ${k}`).toBeGreaterThanOrEqual(1.5);
    });

  it('la dalle et la cartographie partagent la transparence du fond', () => {
    expect(valeur(corps(`${PORTEE} .matrice-cellule[data-rampe] .matrice-fond`), 'opacity')).toBe(
      'var(--risque-opacite)',
    );
    expect(valeur(corps(`${PORTEE} .tdb .tdbv-case:not(.tdbv-chaleur-neutre)`), 'background')).toContain(
      'var(--risque-opacite)',
    );
  });
});

describe('textes de 13 px au moins (constat F20)', () => {
  it('toute taille de texte de la feuille est le plancher du style ou un jeton plus grand', () => {
    const tailles = liste.map((r) => valeur(r.corps, 'font-size')).filter(Boolean);
    expect(tailles.length).toBeGreaterThan(5);
    for (const t of tailles) expect(t, t).toMatch(/^var\(--(verre-texte-min|mantine-font-size-(md|lg|xl))\)$/);
    // Le plancher vaut 13 px au moins, quelle que soit la taille de base.
    expect(lire('verre.css')).toMatch(/--verre-texte-min: max\(13px, 0\.8125rem\);/);
  });

  it('étiquettes des tuiles, journal des Vulnérabilités et cartes de l’accueil passent au plancher', () => {
    const plancher = liste
      .filter((r) => valeur(r.corps, 'font-size') === 'var(--verre-texte-min)')
      .map((r) => r.prelude);
    const tout = plancher.join('\n');
    for (const morceau of [
      '.pc-tuile .pc-etiquette small',
      '.pc-journal__etiquette',
      '.section-label > .page-eyebrow',
      '.acces-carte .mantine-Text-root',
      '.neon-hors',
    ])
      expect(tout, morceau).toContain(morceau);
  });
});

describe('sobriété et accessibilité', () => {
  it('Vulnérabilités : casse de phrase à la place des capitales espacées (constat F19)', () => {
    const r = liste.find((x) => x.prelude.includes('.pc-r-secteur') && valeur(x.corps, 'text-transform'));
    expect(r && valeur(r.corps, 'text-transform')).toBe('none');
    expect(r && valeur(r.corps, 'letter-spacing')).toBe('normal');
    expect(r!.prelude).toContain(".app-main[data-module='vulnerabilites']");
  });

  it('Nuit clair retirée : plus de règle des nombres des puces de filtre propre à la teinte (constat F43)', () => {
    expect(corps(`${CLAIR}[data-teinte='nuit'] .liste-puce__nombre`)).toBe('');
    for (const r of liste.filter((x) => x.prelude.includes('.liste-puce__nombre')))
      expect(r.prelude).not.toContain('data-teinte');
    expect(css).not.toMatch(/#115e59/);
  });

  it('incidents : une zone couvre autant de colonnes que de mois consécutifs (constat F44)', () => {
    for (let n = 2; n <= 12; n++)
      expect(valeur(corps(`${PORTEE} .tdb .tdbv-colonne-boite--${n}`), 'grid-column'), String(n)).toBe(`span ${n}`);
  });
});

describe('références des risques sur une case graduée', () => {
  it('pastille opaque, texte à 4,5:1 au moins, sombre comme clair', () => {
    for (const portee of [PORTEE, CLAIR]) {
      const bloc = corps(`${portee} .ris-carte .matrice-cellule[data-rampe] .matrice-ref`);
      expect(contrast(valeur(bloc, 'background'), valeur(bloc, 'color')), portee).toBeGreaterThanOrEqual(4.5);
    }
  });
});

/* Finition du 06/12/2026 (polish) : commandes indisponibles des fiches lisibles, cibles de 24 px des champs numériques et
   du bouton d'aide, casse de phrase des surtitres de la carte des risques et de la frise du plan d'actions. */
describe('finition du 06/12/2026 : fiches et fenêtres', () => {
  const FENETRE = ':is(.mantine-Modal-content, .mantine-Drawer-content:not(.nav-tiroir))';

  it('jeton de cible : 24 px au moins, défini par verre.css et repris par les zones cliquables de la feuille', () => {
    expect(lire('verre.css')).toMatch(/--verre-cible-min: max\(24px, 1\.5rem\);/);
    expect(css).not.toMatch(/min-height:\s*1\.5rem/);
    expect(
      liste.filter((r) => valeur(r.corps, 'min-height') === 'var(--verre-cible-min)').length,
    ).toBeGreaterThanOrEqual(3);
  });

  it('commande indisponible d’une fiche : pleine opacité, texte secondaire à 4,5:1 sur les fonds mesurés', () => {
    expect(
      valeur(
        corps(`${PORTEE} ${FENETRE} .mantine-Button-root.commande-neon:is(:disabled, [data-disabled])`),
        'opacity',
      ),
    ).toBe('1');
    // Couleur : --fiche-secondaire = --verre-secondaire-2 (neon-fiches-sobres.css, verre.css ; la teinte Nuit et sa
    // feuille verre-nuit.css sont retirées le 06/12/2026).
    const secondaire = (f: string, n: number) =>
      [...lire(f).matchAll(/--verre-secondaire-2:\s*(#[0-9a-f]{6});/g)].map((m) => m[1]!)[n]!;
    const cas: [string, string, string[]][] = [
      ['Verre sombre', secondaire('verre.css', 0), ['#102966', '#23252b']],
      ['Verre clair', secondaire('verre.css', 1), ['#f8f9fc', '#ffffff']],
    ];
    for (const [nom, couleur, fonds] of cas)
      for (const fond of fonds) expect(contrast(couleur, fond), `${nom} sur ${fond}`).toBeGreaterThanOrEqual(4.5);
    // Anciens cas « Nuit sombre » et « Nuit clair » : teinte retirée, verre-nuit.css n'existe plus.
    expect(existsSync(new URL('../src/verre-nuit.css', import.meta.url))).toBe(false);
  });

  it('champs numériques : « moins » et « plus » côte à côte, 24 px de large sur toute la hauteur du champ', () => {
    const zone = corps(
      `${PORTEE} .mantine-NumberInput-wrapper[data-with-right-section]:has(.mantine-NumberInput-controls)`,
    );
    expect(valeur(zone, '--input-right-section-size')).toBe('calc(2 * var(--verre-cible-min))');
    const boutons = corps(`${PORTEE} .mantine-NumberInput-controls`);
    expect(valeur(boutons, 'flex-direction')).toBe('row-reverse');
    expect(valeur(boutons, 'max-width')).toBe('none');
    const bouton = corps(`${PORTEE} .mantine-NumberInput-control`);
    expect(valeur(bouton, 'flex')).toBe('1 1 50%');
    expect(valeur(bouton, 'align-self')).toBe('stretch');
  });

  it('bouton d’aide d’un champ de fiche : 24 px, centré sur le même pictogramme', () => {
    const bloc = corps(
      `${PORTEE} :is(.mantine-Modal-body, .mantine-Drawer-body) .mantine-InputWrapper-root > .champ-aide-bouton`,
    );
    expect(valeur(bloc, 'width')).toBe('var(--verre-cible-min)');
    expect(valeur(bloc, 'height')).toBe('var(--verre-cible-min)');
    expect(valeur(bloc, 'inset-block-start')).toBe('calc((1.125rem - var(--verre-cible-min)) / 2)');
    expect(valeur(bloc, 'inset-inline-end')).toBe('calc((1.125rem - var(--verre-cible-min)) / 2)');
  });
});

describe('finition du 06/12/2026 : casse de phrase', () => {
  /** Spécificité (identifiants, classes et attributs, éléments) d'un sélecteur simple de la feuille, :is() au plus fort. */
  const specificite = (s: string): [number, number, number] => {
    let x = s;
    let plus: [number, number, number] = [0, 0, 0];
    for (const m of s.matchAll(/:is\(([^()]*(?:\([^()]*\)[^()]*)*)\)/g)) {
      const fort = selecteurs(m[1]!)
        .map(specificite)
        .sort((a, b) => b[1] - a[1] || b[2] - a[2])[0]!;
      plus = [plus[0] + fort[0], plus[1] + fort[1], plus[2] + fort[2]];
      x = x.replace(m[0], ' ');
    }
    const classes = (x.match(/\.[\w-]+|\[[^\]]+\]|:(?!is\b)[\w-]+/g) ?? []).length;
    const elements = (x.match(/(^|[\s>+~])[a-z][\w-]*/g) ?? []).length;
    return [plus[0], plus[1] + classes, plus[2] + elements];
  };
  const sobre = regles(lire('verre-sobre.css'));

  for (const classe of ['.ris-carte__surtitre', '.pa-coin'])
    it(`${classe} : ni capitales ni espacement, et la règle passe après les surtitres « peu espacés »`, () => {
      const r = liste.find((x) => x.prelude.includes(classe) && valeur(x.corps, 'text-transform'));
      expect(r && valeur(r.corps, 'text-transform'), classe).toBe('none');
      expect(r && valeur(r.corps, 'letter-spacing'), classe).toBe('normal');
      const mienne = selecteurs(r!.prelude)
        .filter((s) => s.includes(classe))
        .map(specificite);
      const autres = sobre.filter((x) => x.prelude.includes(classe) && valeur(x.corps, 'letter-spacing'));
      expect(autres.length, classe).toBeGreaterThan(0);
      expect(specificite(autres[0]!.prelude.replace(/\s+/g, ' '))[1], classe).toBeGreaterThan(3);
      for (const autre of autres)
        for (const s of mienne) {
          const a = specificite(autre.prelude.replace(/\s+/g, ' '));
          // Feuille chargée après verre-sobre.css : une spécificité égale suffit.
          expect(s[1] > a[1] || (s[1] === a[1] && s[2] >= a[2]), `${classe} : ${s} contre ${a}`).toBe(true);
        }
    });

  it('en-tête d’angle des matrices : un axe par ligne', () => {
    expect(valeur(corps(`${PORTEE} .matrice-risques .matrice-axe`), 'display')).toBe('block');
  });
});

describe('finition du 06/12/2026 : focus de la recherche du menu', () => {
  it('anneau de 2 px à la couleur de focus du menu, comme les entrées du menu (verre.css)', () => {
    const bloc = corps(`${PORTEE} .nav-neon .nav-recherche__champ:has(input:focus-visible)`);
    expect(valeur(bloc, 'outline')).toBe('2px solid var(--menu-focus)');
    expect(valeur(bloc, 'outline-offset')).toBe('1px');
    expect(lire('verre.css')).toMatch(
      /\.nav-neon \.mantine-NavLink-root:focus-visible \{\s*outline: 2px solid var\(--menu-focus\);\s*outline-offset: 1px;/,
    );
  });
});

/* Finition du 06/12/2026 (décision du RSSI du 06/12/2026) : les sourcils de page et les surtitres encore en capitales
   espacées passent en casse de phrase, en « Verre » seulement. Chaque élément visé reçoit text-transform: none et
   letter-spacing: normal, par une règle au moins aussi spécifique que toutes celles qui posent les capitales ou
   l'espacement sur le même élément dans les feuilles chargées avant elle (ordre de apps/web/src/main.tsx). */
describe('finition du 06/12/2026 : casse de phrase sur toute la plateforme', () => {
  type Spec = [number, number, number];
  const compare = (a: Spec, b: Spec) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
  /** Spécificité d'un sélecteur complexe : :is(), :not() et :has() comptent leur argument le plus fort, :where() rien. */
  const spec = (s: string): Spec => {
    let x = s;
    const plus: Spec = [0, 0, 0];
    for (const m of s.matchAll(/:(is|not|has|where)\(([^()]*(?:\([^()]*(?:\([^()]*\)[^()]*)*\)[^()]*)*)\)/g)) {
      if (m[1] !== 'where') {
        const fort = selecteurs(m[2]!.replace(/^\s*>\s*/, ''))
          .map(spec)
          .sort((a, b) => compare(b, a))[0]!;
        plus[0] += fort[0];
        plus[1] += fort[1];
        plus[2] += fort[2];
      }
      x = x.replace(m[0], ' ');
    }
    x = x.replace(/::[\w-]+/g, () => {
      plus[2]++;
      return ' ';
    });
    plus[0] += (x.match(/#[\w-]+/g) ?? []).length;
    plus[1] += (x.match(/\.[\w-]+|\[[^\]]+\]|:[\w-]+/g) ?? []).length;
    plus[2] += (x.match(/(^|[\s>+~])[a-z][\w-]*/g) ?? []).length;
    return plus;
  };
  /** Règles (imbriquées comprises, @media ouvertes) des feuilles chargées avant verre-lisibilite.css. */
  const avant = (() => {
    const main = readFileSync(new URL('../../../apps/web/src/main.tsx', import.meta.url), 'utf8');
    const importes = [...main.matchAll(/^import '(\.\/app\.css|@suivi\/ui\/([\w-]+\.css))';$/gm)];
    const appCss = readFileSync(new URL('../../../apps/web/src/app.css', import.meta.url), 'utf8').replace(
      /\/\*[\s\S]*?\*\//g,
      '',
    );
    // Feuilles de la charte avec leurs @import (styles.css importe neon-assistant.css et polices-essai.css).
    const charte = (f: string) =>
      lire(f).replace(/@import '\.\/([\w-]+\.css)';/g, (_, importee: string) => lire(importee));
    const feuilles = importes.map((m) => (m[1] === './app.css' ? appCss : charte(m[2]!)));
    const noms = importes.map((m) => m[2] ?? 'app.css');
    // verre-lisibilite.css, puis la typographie et les menus du 06/12/2026 (verre-typo.css), chargée en dernier.
    const rangLisibilite = noms.indexOf('verre-lisibilite.css');
    expect(noms.slice(rangLisibilite)).toEqual(['verre-lisibilite.css', 'verre-bureau.css', 'verre-typo.css']);
    expect(noms).toEqual(
      expect.arrayContaining(['styles.css', 'app.css', 'verre.css', 'verre-sobre.css', 'verre-clair.css']),
    );
    const out: { feuille: string; selecteur: string; corps: string }[] = [];
    const parcourir = (texte: string, feuille: string, parent: string) => {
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
        const brut = texte.slice(i, ouvre);
        const prelude = brut.slice(brut.lastIndexOf(';') + 1).trim();
        const bloc = texte.slice(ouvre + 1, j);
        if (prelude.startsWith('@')) parcourir(bloc, feuille, parent);
        else {
          const propres = bloc.replace(/[^;{}]*\{[^{}]*\}/g, '');
          for (const s of selecteurs(prelude)) {
            const selecteur = parent ? `${parent} ${s}` : s;
            out.push({ feuille, selecteur, corps: propres });
            if (bloc.includes('{')) parcourir(bloc, feuille, selecteur);
          }
        }
        i = j + 1;
      }
    };
    feuilles.slice(0, rangLisibilite).forEach((t, k) => parcourir(t, noms[k]!, ''));
    return out;
  })();
  /** Règles antérieures qui posent capitales ou espacement sur un sélecteur dont `classe` est le dernier élément nommé. */
  const concurrentes = (classe: string) =>
    avant.filter(
      (r) =>
        /(^|;|\s)(letter-spacing|text-transform):/.test(r.corps) &&
        new RegExp(`${classe.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w-])`).test(r.selecteur),
    );

  it('sourcils de page : casse de phrase, et la règle passe après verre.css, verre-documents.css et verre-sobre.css', () => {
    const r = liste.find((x) => x.prelude.includes('::before') && x.prelude.includes('data-famille'));
    expect(r && valeur(r.corps, 'text-transform')).toBe('none');
    expect(r && valeur(r.corps, 'letter-spacing')).toBe('normal');
    const miens = selecteurs(r!.prelude);
    expect(miens).toHaveLength(1);
    const mienne = spec(miens[0]!);
    for (const famille of ['organisation', 'pilotage', 'risques', 'documents'])
      expect(miens[0]).toContain(`'${famille}'`);
    const autres = avant.filter(
      (x) =>
        x.selecteur.includes('data-famille') &&
        x.selecteur.endsWith('::before') &&
        /text-transform|letter-spacing/.test(x.corps),
    );
    // verre.css (organisation et pilotage, risques), verre-documents.css, verre-sobre.css.
    expect(new Set(autres.map((x) => x.feuille))).toEqual(
      new Set(['verre.css', 'verre-documents.css', 'verre-sobre.css']),
    );
    for (const autre of autres)
      expect(compare(mienne, spec(autre.selecteur)), autre.selecteur).toBeGreaterThanOrEqual(0);
  });

  /** Surtitres, libellés et coins traités (inventaire du 06/12/2026, élément visé tel qu'écrit dans la règle). */
  const VISES = [
    '.pc-etiquette',
    '.page-eyebrow',
    '.tdb-phare-titre',
    '.tdb-catalogue-groupe h3',
    '.audit-carte > h2',
    '.contexte-bref__libelle',
    '.contexte-repere',
    '.perimetres-graphe-compact .perimetre-sur-titre',
    '.perimetres-graphe-compact .graphe-fournisseur-type',
    '.processus-studio .pr-kicker',
    '.processus-studio .pr-detail-identity dt',
    '.rolev-bloc__titre',
    '.swotc-titre',
    '.swotc-titre > span',
    '.swotc-surtitre',
    '.swot-hero-eyebrow',
    '.swot-axis',
    '.swot-sector-title small',
    '.swot-hub-core small',
    '.pestel-studio .pestel-eyebrow',
    '.pestel-context-hub small',
    '.objectifs-repere',
    '.indv-bloc__titre',
    '.revue-bandeau__sur',
    '.revue-pastille',
    '.revue-temps__sur',
    '.retex-bandeau__chiffres dt',
    '.ebios-colonne',
    '.ris-carte .matrice-risques th',
    '.bb-crumb',
    '.bb-coverage-heading strong',
    '.dda-eyebrow',
    '.dda-section-title',
    '.dda-table th',
    '.dda-modal-libelle > small',
    '.vu-surtitre',
    '.vr-source',
    '.vr-statut',
    '.vr-champs dt',
    '.vr-verre__surtitre',
    '.vr-verre__bloc h3',
    '.timeline-occurrences__coin',
    '.taches-studio .grc-timeline__entete',
    '.retex-bandeau__sur',
    '.retex-bulle__sur',
    '.retex-surtitre',
    '.retex-espace .mantine-InputWrapper-label',
    '.retex-espace .mantine-Combobox-groupLabel',
    '.retex-espace .data-table thead th',
    '.retex-contribution__legende',
    '.docv-detail__bloc h3',
    '.impv-cle',
    '.impv-etape__libelle',
    '.va-nature',
    '.va-etiquette',
    '.vf-faits dt',
    '.veille-etat__titre',
    '.ac-kicker',
    '.ac-faits dt',
    '.sc-pile__titre',
    '.sc-colonne',
    '.parc-etiquette',
    '.parc-mur__nom',
    '.rv__etiquette',
    '.rv__titre-groupe',
    '.rp-surtitre',
    '.cloche-rappels__compte',
    '.maj-libelle',
    '.as-card-kicker',
    '.as-dock .rr-kicker',
  ];
  const regle = liste.find(
    (x) =>
      selecteurs(x.prelude).length === 1 &&
      x.prelude.includes('.cloche-rappels__compte') &&
      valeur(x.corps, 'text-transform'),
  );
  const membres = (() => {
    const s = regle ? selecteurs(regle.prelude)[0]! : '';
    const debut = s.indexOf(':is(');
    return debut < 0 ? [] : selecteurs(s.slice(debut + 4, -1));
  })();

  it('une seule règle limitée au style « Verre » : ni capitales ni espacement', () => {
    expect(selecteurs(regle!.prelude)[0]!.startsWith(`${PORTEE} :is(`)).toBe(true);
    expect(valeur(regle!.corps, 'text-transform')).toBe('none');
    expect(valeur(regle!.corps, 'letter-spacing')).toBe('normal');
  });

  for (const vise of VISES)
    it(`${vise} : casse de phrase, règle au moins aussi spécifique que celles qui l’espacent`, () => {
      expect(membres, vise).toContain(vise);
      const mienne = spec(selecteurs(regle!.prelude)[0]!);
      const classe = vise.match(/\.[\w-]+/g)!.at(-1)!;
      const autres = concurrentes(classe);
      // Feuille chargée après toutes les autres : une spécificité égale suffit.
      for (const autre of autres)
        expect(
          compare(mienne, spec(autre.selecteur)),
          `${vise} contre ${autre.feuille} ${autre.selecteur}`,
        ).toBeGreaterThanOrEqual(0);
    });

  it('chaque élément visé portait des capitales ou un espacement avant cette règle', () => {
    for (const vise of VISES) {
      const classe = vise.match(/\.[\w-]+/g)!.at(-1)!;
      expect(concurrentes(classe).length, vise).toBeGreaterThan(0);
    }
  });

  it('exclus : menu latéral, bascules de style, références, codes CVSS, jeton, bandeau écrit en capitales', () => {
    for (const exclu of [
      '.nav-caption',
      'bascule',
      '.matrice-ref',
      '.ff-impact',
      '.token-input',
      '.na-surtitre',
      '.na-hero-titre',
    ])
      expect(
        liste.filter((r) => r.prelude.includes(exclu) && valeur(r.corps, 'text-transform')),
        exclu,
      ).toEqual([]);
  });
});

/* Lots 1 et 2 du 06/12/2026 (critique Impeccable, décisions du RSSI) : contour des champs à 3:1, focus visible dans les
   fenêtres, textes de connexion lisibles, puces et libellés à 13 px, titres du parcours en casse de phrase, zéros neutres,
   orange réservé au retard. */
describe('lot 1 du 06/12/2026 : accessibilité', () => {
  const NUIT = "[data-teinte='nuit']";
  /** Couleur rgba() posée sur un fond opaque. */
  const composer = (rgba: string, fond: string) => {
    const m = /^rgba\((\d+), (\d+), (\d+), ([\d.]+)\)$/.exec(rgba)!;
    const a = Number(m[4]);
    const f = [1, 3, 5].map((i) => parseInt(fond.slice(i, i + 2), 16));
    return `#${[1, 2, 3]
      .map((i, k) =>
        Math.round(Number(m[i]) * a + f[k]! * (1 - a))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')}`;
  };
  /** Fonds mesurés autour des champs (captures du 06/12/2026 : fenêtres, dont le haut teinté des fenêtres, pages,
      connexion). */
  const FONDS: [string, string, string[]][] = [
    ['Verre sombre', PORTEE, ['#080e49', '#102966', '#103888', '#153c84', '#303238', '#3e3b55', '#131f21', '#12182b']],
    ['Verre clair', CLAIR, ['#ffffff', '#fdfdff', '#f2f3f6', '#e8edf3', '#e7ecf2']],
  ];

  for (const [nom, portee, fonds] of FONDS)
    it(`${nom} : bord des champs à 3:1 au moins sur les fonds mesurés`, () => {
      const bord = valeur(corps(portee), '--verre-champ-bord');
      expect(bord, nom).toMatch(/^rgba\(/);
      for (const fond of fonds)
        expect(contrast(composer(bord, fond), fond), `${nom} sur ${fond}`).toBeGreaterThanOrEqual(3);
    });
  // Anciens cas « Nuit sombre » et « Nuit clair » : teinte retirée le 06/12/2026, plus de jeton de bord qui lui soit
  // propre ; les champs prennent celui de Verre violet.
  for (const [nom, portee] of [
    ['Nuit sombre', `${PORTEE}${NUIT}`],
    ['Nuit clair', `${CLAIR}${NUIT}`],
  ] as const)
    it(`${nom} retirée : plus de bord des champs propre à la teinte`, () => {
      expect(corps(portee), nom).toBe('');
      expect(liste.filter((r) => r.prelude.includes(NUIT) && r.corps.includes('--verre-champ-bord'))).toEqual([]);
    });

  it('le jeton habille les champs, la recherche des listes, la case à cocher et le mot de passe de connexion', () => {
    expect(valeur(corps(`${PORTEE} .mantine-Input-input`), '--verre-creux-bord')).toBe('var(--verre-champ-bord)');
    expect(valeur(corps(`${PORTEE} .liste-recherche:not(:focus-within, [data-rempli='true'])`), 'border-color')).toBe(
      'var(--verre-champ-bord)',
    );
    expect(valeur(corps(`${PORTEE} .mantine-Checkbox-input:not(:checked, [data-indeterminate])`), 'border-color')).toBe(
      'var(--verre-champ-bord)',
    );
    expect(valeur(corps(`${PORTEE} .auth-connexion .auth-champ--secret`), '--suivi-nav-survol')).toBe(
      'var(--verre-champ-bord)',
    );
    // Le jeton des creux décoratifs (rails, segments) reste celui de verre.css.
    expect(css).not.toMatch(/(^|[;{\s])--verre-creux-bord:\s*rgba/);
  });

  it('texte indicatif de connexion : teinte secondaire pleine, 4,5:1 au moins sur le champ', () => {
    const bloc = corps(`${PORTEE} .auth-connexion .auth-champ::placeholder`);
    expect(valeur(bloc, 'color')).toBe('var(--verre-secondaire-2)');
    expect(valeur(bloc, 'opacity')).toBe('1');
    const secondaire = (f: string, n: number) =>
      [...lire(f).matchAll(/--verre-secondaire-2:\s*(#[0-9a-f]{6});/g)].map((m) => m[1]!)[n]!;
    // Fond du champ mesuré à l'écran de connexion (sombre : #0c111f ; clair : blanc).
    for (const [nom, couleur, fond] of [
      ['Verre sombre', secondaire('verre.css', 0), '#0c111f'],
      ['Verre clair', secondaire('verre.css', 1), '#ffffff'],
    ] as const)
      expect(contrast(couleur, fond), nom).toBeGreaterThanOrEqual(4.5);
    // Anciens cas « Nuit sombre » et « Nuit clair » : teinte retirée, verre-nuit.css n'existe plus.
    expect(existsSync(new URL('../src/verre-nuit.css', import.meta.url))).toBe(false);
  });

  it('focus des champs des fenêtres : bord et anneau, par une règle plus précise que les champs creux des fenêtres', () => {
    // Règle des champs creux des fenêtres (verre.css), qui masquait le focus : même chaîne, sans la portée du mode.
    const creux =
      ':is(.mantine-Modal-content, .mantine-Drawer-content:not(.nav-tiroir)) :is(.mantine-Modal-body, .mantine-Drawer-body) .mantine-Input-input:not([data-tone]):not(:where([data-tone]) .mantine-Input-input)';
    expect(lire('verre.css').replace(/\s+/g, ' ')).toContain(`html[data-style='verre'] ${creux} {`);
    // La règle de focus reprend ce sélecteur, plus [data-mantine-color-scheme] et :is(:focus, :focus-within) : plus
    // précise que lui, quel que soit l'ordre des feuilles. Le halo de la teinte Nuit (verre-nuit.css) est retiré.
    const bloc = corps(`${PORTEE} ${creux}:is(:focus, :focus-within)`);
    expect(valeur(bloc, 'border-color')).toBe('var(--verre-focus)');
    expect(bloc.replace(/\s+/g, ' ')).toMatch(
      /box-shadow: var\(--verre-creux-ombre\), 0 0 0 3px color-mix\(in srgb, var\(--verre-focus\) 45%, transparent\);/,
    );
    expect(existsSync(new URL('../src/verre-nuit.css', import.meta.url))).toBe(false);
    expect(css).not.toContain(
      "[data-teinte='nuit'] :is(.mantine-Input-input:focus, .mantine-Input-input:focus-within)",
    );
  });

  it('puces « À faire » et « En cours » et cinq libellés encore sous 13 px : au plancher', () => {
    expect(valeur(corps(`${PORTEE} :is(.tache-etat, .tache-resultat)`), 'font-size')).toBe('var(--verre-texte-min)');
    const r = liste.find((x) => x.prelude.includes('.parc-mur__nom') && valeur(x.corps, 'font-size'));
    expect(r && valeur(r.corps, 'font-size')).toBe('var(--verre-texte-min)');
    for (const libelle of [
      '.perimetres-graphe-compact .perimetre-sur-titre',
      '.perimetres-graphe-compact .graphe-fournisseur-type',
      '.bb-crumb',
      '.bb-coverage-heading strong',
      '.parc-mur__nom',
    ])
      expect(r!.prelude.replace(/\s+/g, ' '), libelle).toContain(libelle);
  });

  it('capitales calculées par la règle de base (.texte-capitales de styles.css), casse de phrase en « Verre »', () => {
    expect(lire('styles.css')).toMatch(/\n\.texte-capitales \{\s*text-transform: uppercase;\s*\}/);
    const bloc = corps(`${PORTEE} .texte-capitales`);
    expect(valeur(bloc, 'text-transform')).toBe('none');
    expect(valeur(bloc, 'letter-spacing')).toBe('normal');
  });
});

describe('lot 2 du 06/12/2026 : couleurs', () => {
  it('décompte nul des dalles : couleur neutre', () => {
    expect(valeur(corps(`${PORTEE} .tdb .tdbv-pied > [data-nul] > dd`), 'color')).toBe('var(--verre-secondaire)');
  });

  it('orange réservé au retard : origine de la frise atténuée, teinte « à faire » neutre et sans halo', () => {
    expect(valeur(corps(`${PORTEE} .pa-origine:not(.pa-origine--vide)`), 'color')).toBe('var(--verre-secondaire)');
    const ton = corps(`${PORTEE} :is(.taches-studio, .validation-rapide) [data-ton='amber']`);
    expect(valeur(ton, '--ton')).toBe('var(--verre-discret)');
    expect(valeur(ton, '--ton-doux')).toBe('var(--verre-survol)');
    expect(valeur(ton, '--ton-texte')).toBe('var(--verre-texte)');
    expect(valeur(corps(`${PORTEE} .tache-etat[data-pouls]::after`), 'content')).toBe('none');
    // Retard (contour et mention) et autres teintes : aucune règle de la feuille ne les touche.
    expect(css).not.toMatch(/data-ton='(red|blue|teal)'/);
  });
});

/* Report des lots 1 à 4 du 06/12/2026 (incidents, contacts de crise, états de lecture, phrases de passage) : habillage
   « Verre » des éléments nouveaux. L'orange reste réservé au retard, la priorité haute garde la couleur d'action. */
describe('report des lots 1 à 4 du 06/12/2026', () => {
  it('échéance dépassée et signalement santé en attente : orange du retard, lisible en sombre et en clair', () => {
    expect(valeur(corps(`${PORTEE} .texte-echeance-incident--retard`), 'color')).toBe('var(--verre-orange)');
    const orange = [...lire('verre.css').matchAll(/--verre-orange:\s*(#[0-9a-f]{6});/g)].map((m) => m[1]!);
    expect(orange).toHaveLength(2);
    // Fonds mesurés de la fiche et du registre (sombre, puis clair).
    for (const fond of ['#1d2227', '#23252b']) expect(contrast(orange[0]!, fond), fond).toBeGreaterThanOrEqual(4.5);
    for (const fond of ['#f4f8fa', '#ffffff']) expect(contrast(orange[1]!, fond), fond).toBeGreaterThanOrEqual(4.5);
  });

  it('priorité P1 ou P2 sur une ligne, sans couleur de retard ni d’erreur', () => {
    const r = liste.find((x) => x.prelude.includes('.priorite-incident-haute'));
    expect(r && valeur(r.corps, 'white-space')).toBe('nowrap');
    for (const x of liste.filter((y) => y.prelude.includes('priorite-incident')))
      expect(x.corps).not.toMatch(/orange|rouge|red/);
  });

  it('alerte des contacts clés : rouge des alertes, jamais orange ; neutre à zéro (rôle « status », non visé)', () => {
    const regles = liste.filter((x) => x.prelude.includes('.alerte-contacts-cles'));
    expect(regles.length).toBeGreaterThanOrEqual(2);
    for (const x of regles) {
      for (const s of selecteurs(x.prelude)) expect(s).toContain(".alerte-contacts-cles[role='alert']");
      expect(x.corps).not.toMatch(/orange/);
    }
  });

  it('« Supprimer l’incident » : rouge de la teinte, à 4,5:1 sur le menu clair', () => {
    expect(valeur(corps(`${PORTEE} .incident-autres-actions .mantine-Menu-item`), 'color')).toBe('var(--verre-rouge)');
    const rouge = [...lire('verre.css').matchAll(/--verre-rouge:\s*(#[0-9a-f]{6});/g)].map((m) => m[1]!);
    expect(contrast(rouge[1]!, '#ffffff')).toBeGreaterThanOrEqual(4.5);
  });

  it('liens des contacts : 24 px de haut ; textes de la Bibliothèque au plancher ; panneau vide de la veille masqué', () => {
    const liens = liste.find((x) => x.prelude.includes('.contacts-crise-lecture'));
    expect(liens && valeur(liens.corps, 'min-height')).toBe('var(--verre-cible-min)');
    const bib = liste.find((x) => x.prelude.includes('.bb-scope'));
    expect(bib && valeur(bib.corps, 'font-size')).toBe('var(--verre-texte-min)');
    expect(valeur(corps(`${PORTEE} .vr-verre__droite:empty`), 'display')).toBe('none');
  });

  it('aucune règle de la teinte Nuit dans ce report', () => {
    const debut = css.indexOf('.texte-echeance-incident--retard');
    expect(debut).toBeGreaterThan(0);
    expect(css.slice(debut)).not.toContain("data-teinte='nuit'");
    // Teinte retirée le 06/12/2026 : plus aucune règle de la feuille ne la lit, avant comme après ce report.
    expect(css).not.toContain('data-teinte');
  });
});
