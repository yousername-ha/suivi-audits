/* Essai du menu épuré, « Rail fixe + sous-pages en onglets » (décision du RSSI du 02/12/2026, remplace la variante B du
   même jour et la variante A du 30/11/2026, branche refonte-verre) : choix propre au navigateur, bouton de l'en-tête après
   ceux des autres essais, en mode sombre comme en mode clair ; section de verre.css limitée au style « Verre » et à
   l'ordinateur : rail fin de 76 px toujours visible, rien ne s'ouvre par-dessus la page au survol ni au focus, et les
   destinations de la famille de la page en onglets sous l'en-tête (SousPages.tsx). */
import type { Action, Module } from '@suivi/shared';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  adresseDeFamille,
  appliquerMenu,
  ecrireDernieres,
  ecrireMenu,
  lireDernieres,
  lireMenu,
  menuSuivant,
  sousPages,
} from '../src/menu-epure';
import { famillesVisibles } from '../src/navigation';

const memoire = () => {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    brut: (k: string) => m.get(k),
  };
};

describe('essai du menu épuré (refonte Verre)', () => {
  it('lit « complet » par défaut, « epure » une fois choisi, sous la clé suivi.verre.menu', () => {
    const s = memoire();
    expect(lireMenu(s)).toBe('complet');
    ecrireMenu('epure', s);
    expect(s.brut('suivi.verre.menu')).toBe('epure');
    expect(lireMenu(s)).toBe('epure');
    ecrireMenu('complet', s);
    expect(lireMenu(s)).toBe('complet');
  });
  it('une valeur inconnue vaut le menu complet', () => {
    for (const v of ['epuré', 'Epure', '', 'true', 'verre2']) {
      expect(lireMenu({ getItem: () => v }), v).toBe('complet');
    }
  });
  it('reste sur le menu complet si le stockage est bloqué', () => {
    const bloque = {
      getItem: () => {
        throw new Error('bloqué');
      },
      setItem: () => {
        throw new Error('bloqué');
      },
    };
    expect(lireMenu(bloque)).toBe('complet');
    expect(() => ecrireMenu('epure', bloque)).not.toThrow();
  });
  it('bascule entre les deux menus', () => {
    expect(menuSuivant('complet')).toBe('epure');
    expect(menuSuivant('epure')).toBe('complet');
  });
  it('pose et retire l’attribut data-menu-verre de <html>, sans toucher data-fenetres-verre ni data-fond', () => {
    const html = { dataset: { fenetresVerre: 'verre2', fond: 'bleu' } as DOMStringMap } as HTMLElement;
    appliquerMenu(html, 'epure');
    expect(html.dataset.menuVerre).toBe('epure');
    expect(html.dataset.fenetresVerre).toBe('verre2');
    expect(html.dataset.fond).toBe('bleu');
    appliquerMenu(html, 'complet');
    expect(html.dataset.menuVerre).toBeUndefined();
    expect(html.dataset.fenetresVerre).toBe('verre2');
    expect(html.dataset.fond).toBe('bleu');
  });
  it('bouton rond de l’en-tête, après la goutte et le bouton des fenêtres, réservé au style « Verre », sombre ou clair', () => {
    const layout = readFileSync(new URL('../src/components/Layout.tsx', import.meta.url), 'utf8');
    expect(layout).toContain('const [menu, basculerMenu] = useMenuEpure();');
    // Variante B : l'essai vaut en mode clair aussi (le mode sombre seul restait la condition de la variante A).
    expect(layout).toContain("const essaiMenu = me.appearance.style === 'verre';");
    expect(layout).toMatch(/\{essaiMenu && \(\s*<Tooltip[\s\S]*?className="theme-bascule menu-bascule"/);
    expect(layout).toContain('aria-label="Menu épuré (essai)"');
    expect(layout).toContain("aria-pressed={menu === 'epure'}");
    expect(layout).toContain("'Menu épuré (essai) · revenir au menu complet'");
    expect(layout).toContain("'Essayer le menu épuré'");
    expect(layout.indexOf('menu-bascule')).toBeGreaterThan(layout.indexOf('fenetres-bascule'));
    expect(layout.indexOf('fenetres-bascule')).toBeGreaterThan(layout.indexOf('fond-bascule'));
    // Le dernier bloc conditionnel qui précède le bouton du menu est celui de l'essai du menu, pas « essaiFond » (sombre).
    const bouton = layout.indexOf('menu-bascule');
    expect(layout.lastIndexOf('{essaiMenu && (', bouton)).toBeGreaterThan(layout.indexOf('fenetres-bascule'));
    expect(layout.lastIndexOf('{essaiFond && (', bouton)).toBeLessThan(layout.lastIndexOf('{essaiMenu && (', bouton));
    // Le repli des familles en quittant le menu suit la même condition, sur ordinateur seulement.
    expect(layout).toContain("const menuEpureActif = menu === 'epure' && essaiMenu && !!ordinateur;");
  });
});

describe('menu épuré : dernière destination de chaque famille, mémorisée dans le navigateur', () => {
  it('lit un objet vide par défaut, puis les destinations écrites, sous la clé suivi.verre.menu.destinations', () => {
    const s = memoire();
    expect(lireDernieres(s)).toEqual({});
    ecrireDernieres({ risques: 'vulnerabilites', organisation: 'fournisseurs' }, s);
    expect(JSON.parse(s.brut('suivi.verre.menu.destinations') ?? '')).toEqual({
      risques: 'vulnerabilites',
      organisation: 'fournisseurs',
    });
    expect(lireDernieres(s)).toEqual({ risques: 'vulnerabilites', organisation: 'fournisseurs' });
  });
  it('ignore une valeur illisible ou étrangère : seuls des identifiants sont gardés, jamais une adresse', () => {
    for (const v of ['', 'risques', '[]', 'null', '"x"', '{', '42'])
      expect(lireDernieres({ getItem: () => v }), v).toEqual({});
    const melange = JSON.stringify({
      risques: 'vulnerabilites',
      pilotage: '/pilotage/revues',
      actions: 'https://exemple.invalid',
      documents: 3,
      'Organisation ': 'contexte',
    });
    expect(lireDernieres({ getItem: () => melange })).toEqual({ risques: 'vulnerabilites' });
  });
  it('reste vide et ne lève rien si le stockage est bloqué', () => {
    const bloque = {
      getItem: () => {
        throw new Error('bloqué');
      },
      setItem: () => {
        throw new Error('bloqué');
      },
    };
    expect(lireDernieres(bloque)).toEqual({});
    expect(() => ecrireDernieres({ risques: 'vulnerabilites' }, bloque)).not.toThrow();
  });
  it('la famille mène à sa dernière destination si elle est encore lisible, sinon à sa première', () => {
    const destinations = [
      { id: 'risques', to: '/pilotage/risques' },
      { id: 'vulnerabilites', to: '/vulnerabilites/vue' },
    ];
    expect(adresseDeFamille(destinations, 'vulnerabilites')).toBe('/vulnerabilites/vue');
    expect(adresseDeFamille(destinations, undefined)).toBe('/pilotage/risques');
    // Droit retiré depuis la visite : la destination n'est plus dans le menu de la personne.
    expect(adresseDeFamille(destinations.slice(0, 1), 'vulnerabilites')).toBe('/pilotage/risques');
    expect(adresseDeFamille(destinations, 'inconnue')).toBe('/pilotage/risques');
  });
});

describe('menu épuré : barre de sous-pages (destinations de la famille en onglets)', () => {
  const tout = () => true;
  const seulement =
    (...modules: Module[]) =>
    (m: Module, a: Action) =>
      modules.includes(m) && a === 'lire';

  it('Risques : « Gestion des risques » et « Vulnérabilités », l’onglet de la page actif', () => {
    const barre = sousPages(famillesVisibles(tout), '/vulnerabilites/failles');
    expect(barre?.famille.id).toBe('risques');
    expect(barre?.onglets.map((o) => o.label)).toEqual(['Gestion des risques', 'Vulnérabilités']);
    expect(barre?.onglets.map((o) => o.to)).toEqual(['/pilotage/risques', '/vulnerabilites/vue']);
    expect(barre?.onglets.filter((o) => o.actif).map((o) => o.id)).toEqual(['vulnerabilites']);
    // Une rubrique de la destination (études EBIOS RM) rend actif l'onglet de sa destination.
    const etudes = sousPages(famillesVisibles(tout), '/pilotage/etudes');
    expect(etudes?.onglets.filter((o) => o.actif).map((o) => o.id)).toEqual(['risques']);
  });

  it('affichée seulement quand la famille a plus d’une destination lisible avec les droits de la personne', () => {
    // Lecture du seul module Vulnérabilités : une destination dans Risques, pas de barre.
    expect(sousPages(famillesVisibles(seulement('vulnerabilites')), '/vulnerabilites/vue')).toBeUndefined();
    // Avec le Pilotage : la gestion des risques s'ajoute, la barre apparaît.
    expect(
      sousPages(famillesVisibles(seulement('vulnerabilites', 'pilotage')), '/vulnerabilites/vue')?.onglets.map(
        (o) => o.id,
      ),
    ).toEqual(['risques', 'vulnerabilites']);
    // Documents : « Imports et exports » demande l'import ou l'export ; sans eux, une seule destination.
    expect(sousPages(famillesVisibles(seulement('documents')), '/documents')).toBeUndefined();
  });

  it('droits respectés : une destination illisible n’a pas d’onglet', () => {
    // Sans le droit de cartographie, la Cartographie du SMSI disparaît des onglets d'Organisation.
    const ids = (can: (m: Module, a: Action) => boolean) =>
      sousPages(famillesVisibles(can), '/pilotage/contexte')?.onglets.map((o) => o.id);
    expect(ids(tout)).toContain('cartographie');
    expect(ids((m, a) => m !== 'cartographie' && a === 'lire')).not.toContain('cartographie');
    expect(ids((m, a) => m !== 'cartographie' && a === 'lire')).toContain('contexte');
  });

  it('suit l’ordre du menu choisi par la personne', () => {
    const ordre = { destinations: { risques: ['vulnerabilites', 'risques'] } };
    expect(sousPages(famillesVisibles(tout, ordre), '/pilotage/risques')?.onglets.map((o) => o.id)).toEqual([
      'vulnerabilites',
      'risques',
    ]);
  });

  it('rien hors du menu : tableau de bord, compte, administration', () => {
    for (const chemin of ['/', '/account', '/plateforme', '/aide', '/systeme'])
      expect(sousPages(famillesVisibles(tout), chemin), chemin).toBeUndefined();
  });

  it('composant : navigation nommée, onglet de la page en aria-current="page", pastille des destinations', () => {
    const composant = readFileSync(new URL('../src/components/SousPages.tsx', import.meta.url), 'utf8');
    expect(composant).toContain('<nav aria-label={`Pages : ${barre.famille.label}`} className="sous-pages">');
    expect(composant).toContain("aria-current={o.actif ? 'page' : undefined}");
    expect(composant).toContain('<LibelleAlerte libelle={o.label} alerte={alertes[o.id]} />');
    expect(composant).not.toMatch(/style=|<style/);
  });
});

describe('menu épuré dans la coquille : rail fixe, info-bulles, aucune ouverture au survol', () => {
  const layout = readFileSync(new URL('../src/components/Layout.tsx', import.meta.url), 'utf8');

  it('la barre de sous-pages n’est rendue qu’en menu épuré sur ordinateur, en tête de la page', () => {
    expect(layout).toContain('const rail = menuEpureActif;');
    expect(layout).toContain('{rail && <SousPages familles={familles} alertes={alertes} />}');
    // Avant les bandeaux et l'en-tête du module (onglets des rubriques, second niveau).
    const barre = layout.indexOf('<SousPages');
    expect(barre).toBeGreaterThan(layout.indexOf('<main'));
    expect(barre).toBeLessThan(layout.indexOf('<ErrorAlert error={logoutError} />'));
    expect(barre).toBeLessThan(layout.indexOf('<OngletsRubriques />'));
  });

  it('aucune ouverture du menu au survol ni au focus : plus de gestionnaire de sortie, familles non dépliables', () => {
    expect(layout).not.toMatch(/onMouseLeave|onMouseEnter|replierAuRepos/);
    expect(layout).toContain('const depliable = !tablette && !rail;');
    expect(layout).toContain('opened={depliable && ouvert === famille.id}');
    expect(layout).toMatch(/\{depliable &&\s*destinations\.map/);
    expect(layout).toContain('onChange={rail ? undefined : (o) => basculer(famille.id, o)}');
    expect(layout).toContain('aria-expanded={rail ? undefined : !tablette && ouvert === famille.id}');
  });

  it('un clic sur une famille mène à sa dernière destination visitée, sinon à la première', () => {
    expect(layout).toContain(
      'to={rail ? adresseDeFamille(destinations, dernieres[famille.id])! : destinations[0]!.to}',
    );
    expect(layout).toMatch(
      /useDernieresDestinations\(\s*rail && lieu \? \{ famille: lieu\.famille\.id, destination: lieu\.destination\.id \} : undefined,/,
    );
  });

  it('info-bulles à droite du rail, au survol et au focus clavier (familles, tableau de bord, compte et administration)', () => {
    expect(layout).toMatch(
      /if \(!rail\) return lien;[\s\S]*?<Tooltip[\s\S]*?position="right"\s*events=\{\{ hover: true, focus: true, touch: false \}\}/,
    );
    expect(layout).toContain("position={rangee && !rail ? 'top' : 'right'}");
    expect(layout).toContain('disabled={!tablette && !rangee && !rail}');
    expect(layout).toContain('events={rangee || rail ? { hover: true, focus: true, touch: false } : undefined}');
  });
});

/* Section de verre.css : chaque règle exige l'attribut de l'essai ; celles de la mise en page exigent l'ordinateur ; aucune
   autre règle de la feuille ne lit l'attribut. */
const brut = readFileSync(new URL('../../../packages/ui/src/verre.css', import.meta.url), 'utf8');
const nuit = readFileSync(new URL('../../../packages/ui/src/verre-nuit.css', import.meta.url), 'utf8');
const TITRE = 'ESSAI : MENU ÉPURÉ';
const debut = brut.lastIndexOf('/* ====', brut.indexOf(TITRE));
const suivant = brut.indexOf('/* ====', brut.indexOf('==== */', brut.indexOf(TITRE)) + 1);
const fin = suivant < 0 ? brut.length : suivant;
const sansCommentaires = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '');
const section = sansCommentaires(brut.slice(debut, fin));
const ESSAI = "html[data-style='verre'][data-menu-verre='epure']";
const CLAIR = ":where([data-mantine-color-scheme='light'])";
const RAIL = '.shell .shell-nav .shell-nav-inner.nav-neon';
const BARRE = '.app-main > .sous-pages';
/** Barre de sous-pages des pages en colonne espacée (finitions du 02/12/2026 : rythme régulier sous la barre). */
const BARRE_COLONNE = `${ESSAI} .app-main:is([data-famille='organisation'], [data-famille='pilotage'], [data-famille='risques'], [data-famille='documents']):has(> .page > .page-header) > .sous-pages`;
const ORDINATEUR = '@media (min-width: 64em)';

interface Regle {
  prelude: string;
  corps: string;
  condition: string;
}
/** Règles de style, avec les conditions imbriquées qui les entourent (@media puis @supports), mises bout à bout. */
function regles(texte: string, condition = ''): Regle[] {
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
    const prelude = texte.slice(i, ouvre).trim().replace(/\s+/g, ' ');
    const corps = texte.slice(ouvre + 1, j);
    if (prelude.startsWith('@')) out.push(...regles(corps, condition ? `${condition} ${prelude}` : prelude));
    else out.push({ prelude, corps, condition });
    i = j + 1;
  }
  return out;
}
function selecteurs(prelude: string): string[] {
  const out: string[] = [];
  let profondeur = 0,
    d = 0;
  for (let k = 0; k < prelude.length; k++) {
    if (prelude[k] === '(') profondeur++;
    else if (prelude[k] === ')') profondeur--;
    else if (prelude[k] === ',' && profondeur === 0) {
      out.push(prelude.slice(d, k).trim());
      d = k + 1;
    }
  }
  out.push(prelude.slice(d).trim());
  return out.map((s) => s.replace(/\s+/g, ' ').replace(/\( /g, '(').replace(/ \)/g, ')').replace(/,\)/g, ')'));
}
const liste = regles(section);
const BOUTON = ".menu-bascule[aria-pressed='true']";
const estBouton = (r: Regle) => selecteurs(r.prelude).every((s) => s.endsWith(BOUTON));
const estJetons = (r: Regle) => selecteurs(r.prelude).every((s) => s === ESSAI || s === `${ESSAI}${CLAIR}`);
const estBarre = (r: Regle) =>
  selecteurs(r.prelude).every((s) => s.startsWith(`${ESSAI} ${BARRE}`) || s === BARRE_COLONNE);
const miseEnPage = liste.filter((r) => !estBouton(r) && !estJetons(r));
const duRail = miseEnPage.filter((r) => selecteurs(r.prelude).every((s) => s.startsWith(`${ESSAI} ${RAIL}`)));
const barre = miseEnPage.filter(estBarre);
const declaration = (r: Regle | undefined, propriete: string) =>
  new RegExp(`(^|[\\s;{])${propriete}:\\s*([^;]+);`).exec(r?.corps ?? '')?.[2]?.trim();
const recherche = (r: Regle) => r.prelude.includes('.nav-recherche:focus-within');

describe('verre.css, essai du menu épuré : sans effet tant que l’essai est désactivé', () => {
  it('la section existe, après celle de l’essai des fenêtres, et contient des règles', () => {
    expect(debut).toBeGreaterThan(brut.indexOf('ESSAI : FENÊTRES ET ICÔNES EN VERRE'));
    expect(liste.length).toBeGreaterThan(4);
    expect(brut.slice(debut, fin)).toContain('Rail fixe + sous-pages en onglets');
  });

  it('chaque sélecteur exige l’attribut de l’essai ; la mise en page vise la coquille, le rail ou la barre de sous-pages', () => {
    for (const r of liste)
      for (const s of selecteurs(r.prelude)) {
        expect(s.startsWith(ESSAI), s).toBe(true);
        if (estBouton(r) || estJetons(r)) continue;
        expect(
          s === `${ESSAI} .shell` ||
            s.startsWith(`${ESSAI} ${RAIL}`) ||
            s.startsWith(`${ESSAI} ${BARRE}`) ||
            s === BARRE_COLONNE,
          s,
        ).toBe(true);
      }
    // Toute la mise en page est rangée : coquille, rail ou barre.
    expect(miseEnPage.length).toBe(1 + duRail.length + barre.length);
  });

  it('mode sombre comme mode clair : aucune règle n’est réservée au mode sombre', () => {
    expect(section).not.toContain(":not([data-mantine-color-scheme='light'])");
    // Le mode clair n'a que ses jetons et l'état du bouton, à spécificité basse (:where) : mêmes règles de mise en page.
    for (const r of miseEnPage) expect(r.prelude, r.prelude).not.toContain('data-mantine-color-scheme');
  });

  it('ordinateur seulement : toute règle de mise en page est sous la condition de largeur', () => {
    expect(miseEnPage.length).toBeGreaterThan(10);
    for (const r of miseEnPage) {
      expect(r.condition, r.prelude).toBe(ORDINATEUR);
      expect(r.condition, r.prelude).not.toMatch(/max-width/);
    }
    for (const r of liste.filter((x) => estBouton(x) || estJetons(x))) expect(r.condition, r.prelude).toBe('');
  });

  it('aucune autre règle de la feuille ne lit l’attribut de l’essai', () => {
    expect(sansCommentaires(brut.slice(0, debut))).not.toContain('data-menu-verre');
    expect(sansCommentaires(brut.slice(fin))).not.toContain('data-menu-verre');
  });

  it('teinte « Nuit technique » : verre-nuit.css ne fait que redéfinir les jetons de l’essai, en sombre et en clair', () => {
    const regNuit = regles(sansCommentaires(nuit).replace(/@font-face\s*\{[^}]*\}/g, '')).filter((r) =>
      r.prelude.includes('data-menu-verre'),
    );
    // Finitions du 02/12/2026 : en mode clair, la rangée des rubriques de la page (second niveau) passe en segment
    // discret, sur ordinateur ; avec leur pendant sombre (ci-dessous), ce sont les seules règles de la teinte, hors jetons,
    // qui lisent l'attribut de l'essai.
    const CLAIR_NUIT =
      "html[data-style='verre'][data-teinte='nuit'][data-menu-verre='epure'][data-mantine-color-scheme='light']";
    const secondNiveau = regNuit.filter((r) => r.prelude.startsWith(`${CLAIR_NUIT} .app-main .onglets-rubriques`));
    expect(secondNiveau.map((r) => r.prelude.slice(CLAIR_NUIT.length))).toEqual([
      ' .app-main .onglets-rubriques',
      ' .app-main .onglets-rubriques a',
      ' .app-main .onglets-rubriques a:hover',
      " .app-main .onglets-rubriques a[aria-current='page']",
      " .app-main .onglets-rubriques a[aria-current='page']::after",
    ]);
    for (const r of secondNiveau) expect(r.condition, r.prelude).toBe(ORDINATEUR);
    // Décision du RSSI du 03/12/2026 : même segment en mode sombre, avec les jetons sombres de la teinte (mêmes règles,
    // même ordre, même condition) ; plus de soulignement de la rubrique active.
    const SOMBRE_NUIT =
      "html[data-style='verre'][data-teinte='nuit'][data-menu-verre='epure']:not([data-mantine-color-scheme='light'])";
    const secondNiveauSombre = regNuit.filter((r) =>
      r.prelude.startsWith(`${SOMBRE_NUIT} .app-main .onglets-rubriques`),
    );
    expect(secondNiveauSombre.map((r) => r.prelude.slice(SOMBRE_NUIT.length))).toEqual([
      ' .app-main .onglets-rubriques',
      ' .app-main .onglets-rubriques a',
      ' .app-main .onglets-rubriques a:hover',
      " .app-main .onglets-rubriques a[aria-current='page']",
      " .app-main .onglets-rubriques a[aria-current='page']::after",
    ]);
    for (const r of secondNiveauSombre) expect(r.condition, r.prelude).toBe(ORDINATEUR);
    secondNiveauSombre.forEach((r, i) => expect(r.corps.trim(), r.prelude).toBe(secondNiveau[i]?.corps.trim()));
    const [railSombre, , survolSombre, activeSombre, traitSombre] = secondNiveauSombre;
    expect(declaration(railSombre, 'border')).toBe('1px solid var(--verre-creux-bord)');
    expect(declaration(railSombre, 'background')).toBe('var(--verre-rail-fond)');
    expect(declaration(survolSombre, 'background')).toBe('var(--verre-survol)');
    expect(declaration(activeSombre, 'border-color')).toBe('var(--verre-relief-bord)');
    expect(declaration(activeSombre, 'background')).toBe('var(--verre-relief-fond)');
    expect(declaration(activeSombre, 'box-shadow')).toBe('var(--verre-relief-ombre)');
    expect(declaration(traitSombre, 'display')).toBe('none');
    // Premier niveau (barre de sous-pages) : toujours souligné, aucune règle de la teinte ne le touche.
    expect(regNuit.filter((r) => r.prelude.includes('sous-pages'))).toEqual([]);
    const jetonsNuit = regNuit.filter((r) => !secondNiveau.includes(r) && !secondNiveauSombre.includes(r));
    expect(jetonsNuit.map((r) => r.prelude)).toEqual([
      "html[data-style='verre'][data-teinte='nuit'][data-menu-verre='epure']:not([data-mantine-color-scheme='light'])",
      CLAIR_NUIT,
    ]);
    for (const r of jetonsNuit)
      for (const j of ['--menu-epure-ombre', '--menu-epure-point', '--menu-epure-point-anneau'])
        expect(declaration(r, j), `${r.prelude} ${j}`).toBeTruthy();
    for (const r of jetonsNuit) expect(r.corps.replace(/--menu-epure-[a-z-]+:[^;]+;/g, '').trim(), r.prelude).toBe('');
  });
});

describe('verre.css, essai du menu épuré : rail fixe, rien par-dessus la page au survol ni au focus', () => {
  const jetons = liste.find((r) => r.prelude === ESSAI);
  const rail = duRail.find((r) => r.prelude === `${ESSAI} ${RAIL}`);
  const colonne = miseEnPage.find((r) => r.prelude === `${ESSAI} .shell`);

  it('rail de 76 px (4,75 rem), marge de 16 px de part et d’autre des liens de 42 px, sans condition d’état', () => {
    expect(declaration(jetons, '--menu-epure-rail')).toBe('4.75rem');
    expect(declaration(rail, 'width')).toBe('var(--menu-epure-rail)');
    expect(declaration(rail, 'padding-inline')).toBe('1rem');
    expect(rail?.condition).toBe(ORDINATEUR);
  });

  it('la page récupère la place : la colonne du menu se réduit au rail et à sa marge', () => {
    expect(colonne?.condition).toBe(ORDINATEUR);
    expect(declaration(colonne, 'grid-template-columns')).toBe(
      'calc(var(--menu-epure-marge) + var(--menu-epure-rail)) minmax(0, 1fr)',
    );
    // Marge du menu dans sa colonne : celle du style « Verre » sur ordinateur.
    expect(declaration(jetons, '--menu-epure-marge')).toBe('0.875rem');
    expect(brut.slice(0, debut)).toContain('margin: 0.875rem 0 0.875rem 0.875rem;');
    for (const r of liste.filter((x) => x !== colonne)) expect(r.corps, r.prelude).not.toMatch(/grid-template/);
  });

  it('aucune ouverture au survol : aucune règle du rail ne dépend du survol, aucun fondu, le rail ne s’élargit jamais', () => {
    // Le survol et le focus clavier ne changent rien au rail (la variante B y ouvrait le menu complet par-dessus la page).
    for (const r of duRail) expect(r.prelude, r.prelude).not.toMatch(/:hover|:focus-visible|:not\(:has/);
    expect(section).not.toMatch(/transition|animation/);
    // Seuls le rail (sa largeur), les boutons ronds de 40 px et le point d'alerte (10 px) déclarent une largeur ; la
    // largeur habituelle du menu (--suivi-nav-l) n'apparaît plus.
    for (const r of duRail.filter((x) => declaration(x, 'width') && x !== rail))
      expect(declaration(r, 'width') === '2.5rem' || r.prelude.endsWith('::after'), r.prelude).toBe(true);
    expect(section).not.toContain('--suivi-nav-l');
    // Rail au-dessus de la page et de l'en-tête collant (100), pour le seul champ de recherche élargi ; sous les
    // fenêtres modales et les tiroirs (200).
    const z = Number(declaration(rail, 'z-index'));
    expect(z).toBeGreaterThan(100);
    expect(z).toBeLessThan(200);
    // Le rail reste dans le flux de sa colonne (collant, verre.css).
    expect(rail?.corps).not.toMatch(/position:/);
  });

  it('aucune ouverture au focus : seul le champ de recherche s’élargit, quand il est actif (clic sur la loupe, Ctrl K)', () => {
    const debord = `${ESSAI} ${RAIL}:has(.nav-recherche:focus-within)`;
    for (const r of duRail.filter((x) => /:focus/.test(x.prelude)))
      for (const s of selecteurs(r.prelude))
        expect(s.startsWith(`${ESSAI} ${RAIL} .nav-recherche:focus-within`) || s === debord, s).toBe(true);
    // Le rail défile seul en hauteur (app.css) : il déborde le temps de la recherche, sans rien changer d'autre (ni
    // largeur, ni position, ni contenu affiché).
    const regleDebord = duRail.find((r) => r.prelude === debord);
    expect(regleDebord?.corps.trim()).toBe('overflow: visible;');
    // Hors du point d'alerte, seuls le champ actif et ses pages trouvées sortent du flux.
    for (const r of duRail.filter((x) => /position:\s*(fixed|absolute)/.test(x.corps)))
      expect(recherche(r) || r.prelude.endsWith('::after'), r.prelude).toBe(true);
    const cadre = duRail.find((r) => r.prelude.endsWith('.nav-recherche:focus-within .nav-recherche__cadre'));
    expect(declaration(cadre, 'inline-size')).toBe('var(--menu-epure-recherche)');
    expect(declaration(jetons, '--menu-epure-recherche')).toBe('20rem');
    const pages = duRail.find(
      (r) => recherche(r) && r.prelude.includes('.nav-recherche__resultats') && /display/.test(r.corps),
    );
    expect(declaration(pages, 'display')).toBe('block');
    expect(declaration(pages, 'inline-size')).toBe('var(--menu-epure-recherche)');
    // Champ inactif : pages trouvées retirées du rendu (une saisie laissée dans le champ ne pousse ni n'élargit le rail).
    const masquees = duRail.find(
      (r) => r.prelude === `${ESSAI} ${RAIL} :is(.nav-recherche__resultats, .nav-recherche__vide)`,
    );
    expect(declaration(masquees, 'display')).toBe('none');
  });

  it('libellés effacés par l’opacité seule (nom accessible lu) ; display seulement pour les pages trouvées', () => {
    const libelles = duRail.find((r) => r.prelude.includes('> .mantine-NavLink-body') && /opacity:\s*0;/.test(r.corps));
    for (const c of [
      '.mantine-NavLink-root:not(.nav-destination) > .mantine-NavLink-body',
      '.nav-marque > span:not(.brand-mark)',
      '.nav-caption',
      '.nav-recherche__champ input',
      '.nav-recherche__touche',
      '.nav-footer > .nav-signature',
      '.nav-footer > .app-version',
    ])
      expect(libelles?.prelude).toContain(c);
    expect(libelles?.corps).not.toMatch(/visibility|display/);
    // Seules les pages trouvées de la recherche changent d'affichage (retirées au repos, rendues quand le champ est actif).
    for (const r of duRail.filter((x) => /(^|[\s;{])display:/.test(x.corps)))
      expect(r.prelude, r.prelude).toMatch(/:is\(\.nav-recherche__resultats, \.nav-recherche__vide\)$/);
    expect(section.match(/display:\s*none/g)?.length).toBe(1);
  });

  it('destinations repliées sans place gardée si elles sont rendues un instant (le rail ne les rend plus)', () => {
    const destinations = duRail.find((r) => r.prelude.includes('.mantine-NavLink-children'));
    expect(destinations?.prelude).toBe(
      `${ESSAI} ${RAIL} .nav-famille + .mantine-NavLink-collapse > .mantine-NavLink-children`,
    );
    expect(declaration(destinations, 'max-block-size')).toBe('0');
    expect(declaration(destinations, 'visibility')).toBe('hidden');
  });

  it('zones cliquables de 40 px au moins dans le rail', () => {
    const admin = duRail.find((r) => r.prelude.endsWith('.nav-administration .mantine-NavLink-root'));
    for (const p of ['width', 'min-width', 'height', 'min-height']) expect(declaration(admin, p), p).toBe('2.5rem');
    const theme = duRail.find((r) => r.prelude.endsWith('.nav-footer .theme-bascule'));
    for (const p of ['width', 'min-width', 'height', 'min-height']) expect(declaration(theme, p), p).toBe('2.5rem');
    const champ = duRail.find((r) => r.prelude === `${ESSAI} ${RAIL} .nav-recherche__champ`);
    expect(declaration(champ, 'block-size')).toBe('2.5rem');
    // Liens du tableau de bord et des familles : 4,75 rem − 2 × 1 rem de marge − 2 px de bord = 42 px de large, 40 px
    // de haut (2,5 rem, verre.css).
    expect(brut.slice(0, debut)).toMatch(/\[data-identite='dashboard'\] \{\s*min-height: 2\.5rem;/);
  });

  it('une famille garde son alerte en point sur son icône (rouge si l’alerte est rouge)', () => {
    const points = duRail.filter((r) => r.prelude.endsWith('> .mantine-NavLink-section::after'));
    expect(points.length).toBe(2);
    for (const r of points)
      expect(r.prelude).toContain('.mantine-NavLink-root:not(.nav-destination):has(.nav-pastille');
    const rouge = points.find((r) => r.prelude.includes(".nav-pastille[data-alerte='rouge']"));
    const commun = points.find((r) => r !== rouge);
    expect(commun?.corps).toMatch(/content:/);
    expect(commun?.corps).toMatch(/position:\s*absolute;/);
    expect(commun?.corps).not.toMatch(/opacity/);
    expect(rouge?.corps).toMatch(/background:\s*#ef4444;/);
  });

  it('aucune taille de texte ni graisse redéfinie dans le rail (lisibilité inchangée)', () => {
    for (const r of duRail) expect(r.corps, r.prelude).not.toMatch(/font-(size|weight)/);
  });
});

describe('verre.css, essai du menu épuré : barre de sous-pages', () => {
  const onglet = barre.find((r) => r.prelude === `${ESSAI} ${BARRE} > .sous-pages__onglet`);
  const actif = barre.find((r) => r.prelude.endsWith(".sous-pages__onglet[aria-current='page']"));
  const conteneur = barre.find((r) => r.prelude === `${ESSAI} ${BARRE}`);

  it('onglets soulignés sur un filet, sans fond', () => {
    expect(declaration(conteneur, 'display')).toBe('flex');
    expect(declaration(conteneur, 'border-block-end')).toBe('1px solid var(--verre-bord)');
    expect(conteneur?.corps).not.toMatch(/background/);
    expect(declaration(onglet, 'border-block-end')).toBe('2px solid transparent');
    expect(declaration(actif, 'border-block-end-color')).toBe('var(--verre-focus)');
  });

  it('texte de 13 px au moins, graisse 500 et 600 pour l’onglet de la page ; zones de 40 px de haut', () => {
    expect(declaration(onglet, 'font-size')).toBe('max(var(--verre-texte-min), 0.875rem)');
    expect(brut).toContain('--verre-texte-min: max(13px, 0.8125rem);');
    expect(declaration(onglet, 'font-weight')).toBe('500');
    expect(declaration(actif, 'font-weight')).toBe('600');
    expect(declaration(onglet, 'min-block-size')).toBe('2.5rem');
  });

  it('focus clavier visible', () => {
    const focus = barre.find((r) => r.prelude.endsWith('.sous-pages__onglet:focus-visible'));
    expect(declaration(focus, 'outline')).toBe('2px solid var(--verre-focus)');
  });
  it('rythme régulier sous la barre : 16 px de marge, aucune dans les pages en colonne espacée de 24 px (au lieu de 40 px)', () => {
    expect(declaration(conteneur, 'margin-block-end')).toBe('var(--mantine-spacing-md)');
    const colonne = barre.find((r) => selecteurs(r.prelude).join() === BARRE_COLONNE);
    expect(colonne?.condition).toBe(ORDINATEUR);
    expect(colonne?.corps.trim()).toBe('margin-block-end: 0;');
    // Colonne espacée de ces pages : 24 px (--mantine-spacing-lg).
    expect(brut).toMatch(
      /\.app-main:is\(\[data-famille='organisation'\], \[data-famille='pilotage'\]\):has\(> \.page > \.page-header\) \{\s*display: flex;\s*flex-direction: column;\s*gap: var\(--mantine-spacing-lg\);/,
    );
  });
});
