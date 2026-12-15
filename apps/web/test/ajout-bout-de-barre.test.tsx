/* « Au bout de la barre » (décision du RSSI du 08/12/2026) : le bouton d'ajout d'une liste est le dernier élément de la
   ligne de sa barre d'outils, après la recherche ; la barre de filtres range à part les commandes annexes (nombre de
   résultats, filtre à segments, export) ; les libellés disent ce qu'ils créent (« Planifier un audit », « Ajouter une
   fiche d'audit »). Données fictives, rendu statique sans réseau. */
import { texteRendu } from './rendu-statique';
import { Button, MantineProvider, SegmentedControl, Text, TextInput } from '@mantine/core';
import { GRC_LIBELLES_AJOUT, PLANS, type MeOut } from '@suivi/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { readFileSync } from 'node:fs';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { BarreFiltres } from '../src/components/BarreFiltres';
import { BoiteOutils } from '../src/components/BarreOutils';
import { PlansSmsi } from '../src/pilotage/Plans';
import { ME_KEY, SessionProvider } from '../src/session';

const lire = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const avecMantine = (el: ReactElement) => renderToStaticMarkup(createElement(MantineProvider, null, el));
const VIDES = new Set(['input', 'img', 'br', 'hr', 'meta', 'link', 'source', 'col', 'area', 'wbr']);

/** Enfants directs (classe, sinon balise) du premier élément qui porte `classe`, lus dans le rendu statique. */
function enfantsDirects(html: string, classe: string): string[] {
  const debut = html.indexOf(`class="${classe}"`);
  if (debut < 0) return [];
  const balises = /<(\/?)([a-zA-Z][\w-]*)([^>]*?)(\/?)>/g;
  balises.lastIndex = html.indexOf('>', debut) + 1;
  const enfants: string[] = [];
  let profondeur = 0;
  for (let m = balises.exec(html); m; m = balises.exec(html)) {
    const [, fermante, nom, attributs, autoFermante] = m;
    if (fermante) {
      if (profondeur === 0) break;
      profondeur--;
      continue;
    }
    if (profondeur === 0) enfants.push(/class="([^"]*)"/.exec(attributs!)?.[1] ?? nom!);
    if (!autoFermante && !VIDES.has(nom!.toLowerCase())) profondeur++;
  }
  return enfants;
}

/** Contenu du premier élément qui porte `classe` (jusqu'à sa balise fermante). */
function contenu(html: string, classe: string): string {
  const debut = html.indexOf(`class="${classe}"`);
  if (debut < 0) return '';
  const depart = html.indexOf('>', debut) + 1;
  const balises = /<(\/?)([a-zA-Z][\w-]*)([^>]*?)(\/?)>/g;
  balises.lastIndex = depart;
  let profondeur = 0;
  for (let m = balises.exec(html); m; m = balises.exec(html)) {
    const [, fermante, nom, , autoFermante] = m;
    if (fermante) {
      if (profondeur === 0) return html.slice(depart, m.index);
      profondeur--;
    } else if (!autoFermante && !VIDES.has(nom!.toLowerCase())) profondeur++;
  }
  return html.slice(depart);
}

const rien = () => {};

describe('BoiteOutils : la case d’ajout ferme la ligne', () => {
  it('vues, titre, recherche, outils de la page, puis l’ajout, en dernier', () => {
    const html = avecMantine(
      createElement(BoiteOutils, {
        label: 'Outils des fiches fictives',
        vues: [{ value: 'liste', label: 'Vue liste', icone: createElement('span', null, 'L') }],
        vue: 'liste',
        titre: '12 fiches fictives',
        total: 12,
        affiches: 12,
        recherche: { label: 'Rechercher dans les fiches fictives', value: '', onChange: rien },
        puces: [
          {
            cle: 'etat',
            libelle: 'État',
            valeur: null,
            options: [
              { value: 'a', label: 'Ouvertes', compte: 7 },
              { value: 'b', label: 'Closes', compte: 5 },
            ],
            onChange: rien,
          },
        ],
        filtres: { actifs: 0, contenu: createElement('p', null, 'Champ fictif') },
        ajout: createElement('button', { type: 'button' }, 'Ajouter une fiche fictive'),
        children: createElement('button', { type: 'button', className: 'outil-fictif' }, 'Outil fictif'),
      }),
    );
    const ligne = enfantsDirects(html, 'liste-outils__ligne');
    expect(ligne.at(-1)).toBe('barre-outils__ajout');
    expect(ligne.indexOf('liste-recherche')).toBeGreaterThan(-1);
    expect(ligne.indexOf('liste-recherche')).toBeLessThan(ligne.indexOf('barre-outils__ajout'));
    expect(ligne.indexOf('outil-fictif')).toBeLessThan(ligne.indexOf('barre-outils__ajout'));
    expect(contenu(html, 'barre-outils__ajout')).toContain('Ajouter une fiche fictive');
    // Les puces et « Plus de filtres » restent hors de la ligne, sous elle (ou à côté en Verre).
    expect(contenu(html, 'liste-outils__ligne')).not.toContain('Plus de filtres');
  });

  it('une barre réduite à l’ajout garde sa ligne, l’ajout en dernier', () => {
    const html = avecMantine(
      createElement(BoiteOutils, {
        label: 'Outils fictifs',
        ajout: createElement('button', { type: 'button' }, 'Ajouter un élément fictif'),
      }),
    );
    expect(enfantsDirects(html, 'liste-outils__ligne')).toEqual(['liste-outils__titre', 'barre-outils__ajout']);
  });

  it('une barre réduite à ses filtres et à l’ajout : l’ajout après « Plus de filtres », au bout (Objectifs et indicateurs)', () => {
    // Décision du RSSI du 09/12/2026 : sur la page Objectifs et indicateurs, les ajouts passaient avant « Plus de
    // filtres » (ligne ouverte pour eux seuls) ; ils ferment désormais la barre, comme partout ailleurs.
    const html = avecMantine(
      createElement(BoiteOutils, {
        label: 'Outils fictifs',
        filtres: { actifs: 0, contenu: createElement('p', null, 'Champ fictif') },
        ajout: createElement('button', { type: 'button' }, 'Ajouter un élément fictif'),
      }),
    );
    expect(html).not.toContain('liste-outils__ligne');
    expect(enfantsDirects(html, 'liste-outils')).toEqual(['liste-puces', 'barre-outils__ajout']);
    expect(html.indexOf('Ajouter un élément fictif')).toBeGreaterThan(html.indexOf('Plus de filtres'));
    expect(contenu(html, 'liste-puces')).not.toContain('Ajouter un élément fictif');
    // La page garde la prop `ajout` de sa barre, sans recherche, titre ni outils qui rouvriraient la ligne.
    const page = lire('../src/pilotage/ObjectifsProcessus.tsx');
    const barre = page.slice(page.indexOf('<BoiteOutils'), page.indexOf('/>', page.indexOf('filtres={')));
    expect(barre).toContain('ajout={');
    for (const prop of ['recherche=', 'titre=', 'vues=', 'champRecherche=']) expect(barre).not.toContain(prop);
  });

  it('la case d’ajout se range à droite, même passée à la ligne ; les annexes ont leur case', () => {
    const css = lire('../../../packages/ui/src/styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
    const regle = (sel: string) => css.slice(css.indexOf(`${sel} {`), css.indexOf('}', css.indexOf(`${sel} {`)));
    expect(regle('.barre-outils__ajout')).toMatch(/margin-inline-start: auto;/);
    expect(regle('.barre-outils__ajout')).toMatch(/justify-content: flex-end;/);
    expect(regle('.barre-outils__ajout')).toMatch(/flex-wrap: wrap;/);
    expect(regle('.barre-outils__annexes')).toMatch(/flex-wrap: wrap;/);
  });
});

describe('BarreFiltres : l’ajout à part des commandes annexes', () => {
  const rendu = () =>
    avecMantine(
      <BarreFiltres
        label="Registre fictif"
        actions={<Button variant="default">Tout replier</Button>}
        ajout={<Button>Ajouter un élément fictif</Button>}
      >
        <SegmentedControl
          aria-label="Filtre du registre"
          value="open"
          data={[
            { value: 'open', label: 'Ouverts' },
            { value: 'all', label: 'Tous' },
          ]}
        />
        <TextInput label="Rechercher dans le registre fictif" value="" />
        <Text size="sm">6 résultats fictifs</Text>
        <Button variant="light">Exporter</Button>
      </BarreFiltres>,
    );

  it('la case d’ajout ne porte que l’ajout ; compteur, filtre à segments, export et repli sont dans les annexes', () => {
    const html = rendu();
    const ajout = contenu(html, 'barre-outils__ajout');
    expect(ajout).toContain('Ajouter un élément fictif');
    for (const annexe of ['6 résultats fictifs', 'Exporter', 'Tout replier', 'Ouverts'])
      expect(ajout).not.toContain(annexe);
    const annexes = contenu(html, 'barre-outils__annexes');
    for (const annexe of ['6 résultats fictifs', 'Exporter', 'Tout replier', 'Ouverts'])
      expect(annexes).toContain(annexe);
    expect(annexes).not.toContain('Ajouter un élément fictif');
  });

  it('les annexes précèdent l’ajout, qui ferme la ligne', () => {
    const ligne = enfantsDirects(rendu(), 'liste-outils__ligne');
    expect(ligne.at(-1)).toBe('barre-outils__ajout');
    expect(ligne.indexOf('barre-outils__annexes')).toBeGreaterThan(-1);
    expect(ligne.indexOf('barre-outils__annexes')).toBeLessThan(ligne.indexOf('barre-outils__ajout'));
  });

  it('sans ajout ni annexe, aucune case vide', () => {
    const html = avecMantine(
      <BarreFiltres label="Registre fictif">
        <TextInput label="Rechercher dans le registre fictif" value="" />
      </BarreFiltres>,
    );
    expect(html).not.toContain('barre-outils__ajout');
    expect(html).not.toContain('barre-outils__annexes');
  });
});

describe('Audits et exercices : deux blocs, deux libellés distincts', () => {
  const P = '00000000-0000-4000-8000-000000000001';
  const rendre = (vue: 'audit' | 'exo' | 'planning') => {
    const qc = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
    qc.setQueryData(ME_KEY, {
      stage: 'ok',
      permissions: ['pilotage:lire', 'pilotage:modifier'],
      preferences: null,
      appearance: { theme: 'sombre', densite: 'normale', style: 'verre', fenetres: 'sobres' },
    } as unknown as MeOut);
    qc.setQueryData(['plans', P], {
      version: 1,
      plans: [],
      recurrences: [],
      annees: [],
      indicateurs: [],
      mesures: [],
    });
    return renderToStaticMarkup(
      createElement(
        QueryClientProvider,
        { client: qc },
        createElement(
          MantineProvider,
          null,
          createElement(
            MemoryRouter,
            null,
            createElement(SessionProvider, {
              fallback: 'Session absente',
              children: createElement(PlansSmsi, { vue, smsi: P }),
            }),
          ),
        ),
      ),
    );
  };
  const boutons = (html: string) =>
    [...html.matchAll(/<button[^>]*>([\s\S]*?)<\/button>/g)].map((m) =>
      texteRendu(m[1]!)
        .replace(/&#x27;/g, '’')
        .trim(),
    );

  it('le programme annuel planifie, le registre ajoute une fiche', () => {
    expect(boutons(rendre('audit'))).toContain('Planifier un audit');
    expect(boutons(rendre('exo'))).toContain('Planifier un exercice');
    expect(GRC_LIBELLES_AJOUT.audit).toBe('Ajouter une fiche d’audit');
    expect(GRC_LIBELLES_AJOUT.continuity_exercise).toBe('Ajouter une fiche d’exercice');
    expect(PLANS.audit.ajout).not.toBe(GRC_LIBELLES_AJOUT.audit);
    expect(PLANS.exo.ajout).not.toBe(GRC_LIBELLES_AJOUT.continuity_exercise);
    for (const vue of ['audit', 'exo'] as const) expect(boutons(rendre(vue))).not.toContain('Ajouter');
    // Le registre de la page prend son libellé dans la table partagée.
    // (En Verre, la revue de direction garde son « + Revue vierge » ; les autres registres lisent la table partagée.)
    expect(lire('../src/pilotage/Registry.tsx')).toContain(': GRC_LIBELLES_AJOUT[kind]}');
    const page = lire('../src/pages/Pilotage.tsx');
    expect(page).toContain('<PlansSmsi vue="audit" smsi={smsi} />');
    expect(page).toContain('<PlansSmsi vue="exo" smsi={smsi} lectureSignaleeAilleurs />');
  });

  it('planning annuel : un ajout par plan, au bout de la barre', () => {
    const html = rendre('planning');
    // Décision du RSSI du 09/12/2026 : la barre du planning n'a que son filtre « Plan affiché » (dans « Plus de
    // filtres ») et ses ajouts ; ceux-ci ferment la barre, après « Plus de filtres », au lieu d'ouvrir une ligne avant.
    expect(enfantsDirects(html, 'liste-outils').at(-1)).toBe('barre-outils__ajout');
    expect(html.indexOf('Planifier une formation')).toBeGreaterThan(html.indexOf('Plus de filtres'));
    const ajout = boutons(contenu(html, 'barre-outils__ajout'));
    expect(ajout).toEqual([
      'Planifier une formation',
      'Planifier une action de sensibilisation',
      'Planifier un audit',
      'Planifier un exercice',
    ]);
    expect(html).not.toContain('Ajouter :');
  });
});

describe('ajouts déplacés au bout d’une barre', () => {
  /** Le libellé est dans la prop `ajout` de la barre la plus proche qui le précède. */
  const dansAjout = (fichier: string, libelle: string) => {
    const src = lire(fichier);
    const i = src.indexOf(libelle);
    expect(i, `${fichier} : ${libelle}`).toBeGreaterThan(-1);
    const barre = Math.max(src.lastIndexOf('<BoiteOutils', i), src.lastIndexOf('<BarreFiltres', i));
    expect(barre, `${fichier} : ${libelle}`).toBeGreaterThan(-1);
    expect(src.lastIndexOf('ajout=', i), `${fichier} : ${libelle}`).toBeGreaterThan(barre);
  };
  it.each([
    // Décision du RSSI du 09/12/2026 : libellés harmonisés (« Ajouter un incident », « Ajouter un processus »).
    ['../src/incidents/Incidents.tsx', 'Ajouter un incident</Button>'],
    ['../src/processus/ProcessusStudio.tsx', 'Ajouter un processus'],
    ['../src/incidents/Crise.tsx', 'Ajouter un contact</Button>'],
    ['../src/incidents/Crise.tsx', 'Ajouter un scénario'],
    ['../src/pilotage/ObjectifsProcessus.tsx', 'Ajouter un indicateur'],
    ['../src/pilotage/EvaluationsClausier.tsx', 'Ajouter une évaluation'],
    ['../src/pages/AdminAccess.tsx', 'Créer un compte'],
    ['../src/pages/AdminAccess.tsx', 'Créer un groupe'],
    ['../src/vulnerabilites/GroupesMachines.tsx', 'Créer un groupe de machines'],
    ['../src/pages/Grc.tsx', '{GRC_LIBELLES_AJOUT[k]}'],
  ])('%s : « %s »', dansAjout);

  it('l’organisation d’audit n’imite plus la case d’ajout hors d’une barre', () => {
    const src = lire('../src/audit/Organisation.tsx');
    expect(src).not.toContain('className="barre-outils__ajout"');
    expect(src).toContain('ajout={ajouts}');
  });

  it('plus de bouton « Ajouter » seul ni de libellé généré sans article', () => {
    expect(lire('../src/pilotage/Plans.tsx')).not.toMatch(/>\s*Ajouter\s*</);
    expect(lire('../src/pilotage/Plans.tsx')).not.toContain('Ajouter : ');
    expect(lire('../src/grc/Ebios.tsx')).not.toContain('Ajouter : ');
    expect(lire('../src/pilotage/Registry.tsx')).not.toContain("'Ajouter ' +");
    expect(lire('../src/vulnerabilites/MotsNonMasques.tsx')).toContain('Ajouter le mot');
  });
});
