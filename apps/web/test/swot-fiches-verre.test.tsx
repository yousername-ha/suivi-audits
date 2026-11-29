/* SWOT construit depuis les fiches du registre (ADR 0116, décisions du RSSI du 29/11/2026), style « Verre » : chaque quadrant
   liste d'abord les éléments des fiches (pictogramme de la source, intitulé, lien qui ouvre la fiche avec retour), puis les
   lignes saisies de l'analyse affichée, marquées « saisi » ; la matrice s'affiche sans analyse dès qu'une fiche y figure.
   Enjeux externes orientés (décisions du RSSI du 29/11/2026) : opportunités et menaces, lien vers le registre des enjeux.
   PESTEL : enjeux seulement ; registre des enjeux avec « Sens » à côté de « Classement » ; sous chaque enjeu, « N risques
   liés ». Autres styles inchangés. Données fictives, rendu statique sans réseau (requêtes préremplies). */
import { MantineProvider } from '@mantine/core';
import {
  PESTEL_PAR_DEFAUT,
  regrouperPestel,
  type ElementSwot,
  type GrcObject,
  type MeOut,
  type ProcessusCartes,
  type SwotFiches,
  type SwotSynthese,
} from '@suivi/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { readFileSync } from 'node:fs';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { CARTES_PROCESSUS_KEY } from '../src/processus/CartesProcessus';
import { ME_KEY, SessionProvider } from '../src/session';
import { PestelStudio } from '../src/pilotage/PestelStudio';
import { SWOT_FICHES_KEY, SWOT_SYNTHESE_KEY, SwotMatrice } from '../src/pilotage/SwotMatrice';
import { OPTIONS_SENS, sensAffiche, sensReglable } from '../src/pilotage/pestel-presentation';
import {
  QUADRANTS_SWOT,
  elementsFiches,
  libelleIndicateur,
  lienAvecRetour,
  pastillesFiches,
  pastillesSynthese,
} from '../src/pilotage/swot-presentation';

const P = '00000000-0000-4000-8000-000000000001';
const R1 = '55555555-5555-4555-8555-555555555555';
const C1 = '66666666-6666-4666-8666-666666666666';
const lire = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const decode = (h: string) =>
  h
    .replace(/&amp;/g, '&')
    .replace(/&#x27;/g, '’')
    .replace(/&quot;/g, '"');
const texte = (h: string) =>
  decode(h)
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
/** Quadrant rendu (article de la matrice), de sa balise ouvrante à sa fermeture. */
const quadrant = (h: string, cle: string) => {
  const debut = h.indexOf(`<article class="swot-sector" data-key="${cle}"`);
  return h.slice(debut, h.indexOf('</article>', debut));
};

const vides = { objectifs: [], indicateurs: [], swots: [], risques: [], fournisseurs: [] };
const SW1: GrcObject = {
  id: 'legacy:swots:SW1',
  smsiId: P,
  kind: 'swot',
  name: 'SW1',
  data: { date: '2026-10-12', version: '1', strengths: 'Force saisie fictive', threats: 'Menace saisie fictive' },
  version: 3,
  createdAt: '2026-03-01T09:00:00.000Z',
  createdBy: 'compte-fictif',
  updatedAt: '2026-03-12T10:00:00.000Z',
  updatedBy: 'compte-fictif',
  legacyKey: 'swots',
  legacyId: 'SW1',
  archived: false,
};
const CARTES = {
  types: [
    { id: 't1', code: 'Realisation', label: 'Réalisation', description: '', tint: 'bleu', rank: 1, archived: false },
  ],
  processus: [
    {
      id: 'PR1',
      ref: 'legacy:processes:PR1',
      name: 'Processus fictif sans analyse',
      owner: '',
      family: 'Realisation',
      parent: '',
      purpose: '',
      rattaches: vides,
    },
    {
      id: 'PR2',
      ref: 'legacy:processes:PR2',
      name: 'Accueil fictif',
      owner: 'Pilote fictif',
      family: 'Realisation',
      parent: '',
      purpose: '',
      rattaches: {
        ...vides,
        swots: [{ ref: 'legacy:swots:SW1', id: 'SW1', name: 'SW1', via: 'fiche', lienId: null }],
      },
    },
    {
      id: 'PR3',
      ref: 'legacy:processes:PR3',
      name: 'Processus fictif sans rien',
      owner: '',
      family: 'Realisation',
      parent: '',
      purpose: '',
      rattaches: vides,
    },
  ],
  candidats: vides,
} as unknown as ProcessusCartes;
const element = (e: Partial<ElementSwot> & Pick<ElementSwot, 'quadrant' | 'source' | 'ref' | 'intitule'>) =>
  ({ detail: '', lien: null, analyse: null, ...e }) as ElementSwot;
const FICHES_PR2: SwotFiches = {
  processus: { ref: 'legacy:processes:PR2', nom: 'Accueil fictif' },
  tronque: false,
  elements: [
    element({
      quadrant: 'S',
      source: 'indicateur',
      ref: 'legacy:indicators:IND1',
      intitule: 'Taux fictif atteint',
      detail: '95 · cible ≥ 90',
      lien: `/pilotage/indicateurs?perimetre=${P}&fiche=IND1`,
    }),
    element({
      quadrant: 'W',
      source: 'constat',
      ref: `object:${C1}`,
      intitule: 'Écart fictif majeur',
      detail: 'Non-conformité majeure',
      lien: `/pilotage/amelioration?perimetre=${P}&ouvrir=${C1}`,
    }),
    element({
      quadrant: 'T',
      source: 'risque',
      ref: `object:${R1}`,
      intitule: 'Risque fictif élevé',
      detail: 'Élevé',
      lien: `/pilotage/risques?perimetre=${P}&ouvrir=${R1}`,
    }),
    // Enjeu externe défavorable (sens réglé dans le registre des enjeux) : menace, lien vers sa ligne du registre.
    element({
      quadrant: 'T',
      source: 'enjeu',
      ref: 'issue:abc',
      intitule: 'Enjeu fictif défavorable',
      detail: 'Enjeu externe défavorable',
      lien: `/pilotage/pestel?perimetre=${P}&enjeu=issue%3Aabc`,
    }),
    // Les lignes saisies rendues par l'API ne sont pas reprises : l'écran lit celles de l'analyse affichée.
    element({ quadrant: 'S', source: 'saisi', ref: 'legacy:swots:SW1:S:0', intitule: 'Doublon fictif', analyse: 'x' }),
  ],
};
const FICHES_PR1: SwotFiches = {
  processus: { ref: 'legacy:processes:PR1', nom: 'Processus fictif sans analyse' },
  tronque: false,
  elements: [
    element({
      quadrant: 'O',
      source: 'constat',
      ref: `object:${C1}`,
      intitule: 'Piste fictive',
      detail: 'Piste de progrès',
      lien: `/pilotage/amelioration?perimetre=${P}&ouvrir=${C1}`,
    }),
    element({
      quadrant: 'O',
      source: 'enjeu',
      ref: `context:${C1}:0`,
      intitule: 'Enjeu fictif favorable',
      detail: 'Enjeu externe favorable',
      lien: `/pilotage/pestel?perimetre=${P}&enjeu=context%3A${C1}%3A0`,
    }),
  ],
};

function client(style: 'verre' | 'sage', synthese?: SwotSynthese) {
  const qc = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
  qc.setQueryData(ME_KEY, {
    stage: 'ok',
    permissions: ['pilotage:lire', 'pilotage:modifier'],
    preferences: null,
    appearance: { theme: 'sombre', densite: 'normale', style, fenetres: 'sobres' },
  } as unknown as MeOut);
  qc.setQueryData(CARTES_PROCESSUS_KEY(P), CARTES);
  qc.setQueryData(['grc', P, 'swot-processus-natifs'], []);
  for (const p of ['PR1', 'PR2', 'PR3']) qc.setQueryData(['grc', P, 'links', `legacy:processes:${p}`], []);
  qc.setQueryData(['grc', P, 'swot-matrice', 'legacy:swots:SW1'], SW1);
  qc.setQueryData(SWOT_FICHES_KEY(P, 'legacy:processes:PR2'), FICHES_PR2);
  qc.setQueryData(SWOT_FICHES_KEY(P, 'legacy:processes:PR1'), FICHES_PR1);
  qc.setQueryData(SWOT_FICHES_KEY(P, 'legacy:processes:PR3'), { ...FICHES_PR1, elements: [] });
  if (synthese) qc.setQueryData(SWOT_SYNTHESE_KEY(P), synthese);
  return qc;
}
const rendu = (
  e: ReactElement,
  style: 'verre' | 'sage' = 'verre',
  adresse = '/pilotage/swot?processus=PR2',
  synthese?: SwotSynthese,
) =>
  renderToStaticMarkup(
    createElement(
      QueryClientProvider,
      { client: client(style, synthese) },
      createElement(
        MantineProvider,
        null,
        createElement(
          MemoryRouter,
          { initialEntries: [adresse] },
          createElement(SessionProvider, { fallback: 'Session absente', children: e }),
        ),
      ),
    ),
  );
const matrice = () =>
  createElement(SwotMatrice, {
    smsi: P,
    objects: [SW1],
    owners: [],
    writable: true,
    onOpen: () => undefined,
    onCreate: () => undefined,
    onHistory: () => undefined,
    total: 1,
    children: createElement('p', null, 'Registre fictif'),
  });

describe('SWOT construit depuis les fiches : fonctions de présentation', () => {
  it('éléments des fiches d’un quadrant, sans les lignes saisies rendues par l’API', () => {
    const [S, W, , T] = QUADRANTS_SWOT;
    expect(elementsFiches(FICHES_PR2.elements, S).map((e) => e.intitule)).toEqual(['Taux fictif atteint']);
    expect(elementsFiches(FICHES_PR2.elements, W).map((e) => e.intitule)).toEqual(['Écart fictif majeur']);
    expect(elementsFiches(FICHES_PR2.elements, T).map((e) => e.intitule)).toEqual([
      'Risque fictif élevé',
      'Enjeu fictif défavorable',
    ]);
    expect(elementsFiches(undefined, S)).toEqual([]);
  });
  it('quadrants renseignés : fiches ou lignes de l’analyse affichée', () => {
    expect(pastillesFiches(FICHES_PR2.elements, undefined)).toEqual({ S: true, W: true, O: false, T: true });
    expect(pastillesFiches([], { opportunities: 'Une ligne' })).toEqual({ S: false, W: false, O: true, T: false });
    expect(pastillesFiches([], undefined)).toEqual({ S: false, W: false, O: false, T: false });
  });
  it('lien avec retour vers la page du SWOT', () => {
    expect(lienAvecRetour('/pilotage/risques?ouvrir=x', '/pilotage/swot?processus=PR2')).toBe(
      '/pilotage/risques?ouvrir=x&retour=%2Fpilotage%2Fswot%3Fprocessus%3DPR2',
    );
    expect(lienAvecRetour('/pilotage/risques', '/a')).toBe('/pilotage/risques?retour=%2Fa');
  });
});

describe('SWOT construit depuis les fiches : rendu Verre', () => {
  it('fiches d’abord (pictogramme, intitulé en lien vers la fiche), puis lignes saisies marquées « saisi »', () => {
    const h = rendu(matrice());
    const forces = quadrant(h, 'S');
    // Compteur : une fiche et une ligne saisie ; le doublon rendu par l'API n'est pas affiché.
    expect(texte(forces)).toContain('Forces 2 éléments');
    expect(texte(forces)).not.toContain('Doublon fictif');
    expect(forces.indexOf('Taux fictif atteint')).toBeLessThan(forces.indexOf('Force saisie fictive'));
    expect(forces).toContain('class="swotc-fiche" data-source="indicateur"');
    expect(decode(forces)).toContain(
      `href="/pilotage/indicateurs?perimetre=${P}&fiche=IND1&retour=%2Fpilotage%2Fswot%3Fprocessus%3DPR2"`,
    );
    expect(decode(forces)).toContain('title="95 · cible ≥ 90"');
    expect(texte(forces)).toContain('Indicateur : Taux fictif atteint (95 · cible ≥ 90)');
    expect(texte(forces)).toMatch(/Force saisie fictive saisi/);
    // Faiblesses et menaces : constat et risque ouvrent leur fiche.
    expect(decode(quadrant(h, 'W'))).toContain(`/pilotage/amelioration?perimetre=${P}&ouvrir=${C1}&retour=`);
    const menaces = quadrant(h, 'T');
    expect(decode(menaces)).toContain(`/pilotage/risques?perimetre=${P}&ouvrir=${R1}&retour=`);
    expect(menaces.indexOf('Risque fictif élevé')).toBeLessThan(menaces.indexOf('Menace saisie fictive'));
    // Enjeu externe défavorable : menace, après les risques, lien vers sa ligne du registre des enjeux.
    expect(menaces).toContain('class="swotc-fiche" data-source="enjeu"');
    expect(menaces.indexOf('Risque fictif élevé')).toBeLessThan(menaces.indexOf('Enjeu fictif défavorable'));
    expect(decode(menaces)).toContain(`href="/pilotage/pestel?perimetre=${P}&enjeu=issue%3Aabc&retour=`);
    expect(texte(menaces)).toContain('Enjeu : Enjeu fictif défavorable (Enjeu externe défavorable)');
    expect(texte(quadrant(h, 'O'))).toContain('Aucun élément renseigné.');
    // Repère du rail du processus affiché : quadrants renseignés par les fiches et l'analyse.
    expect(h).toContain('aria-label="Analyse affichée : Forces, Faiblesses, Menaces renseignés ; Opportunités vides"');
    // Visuel et disposition conservés : même grille, même en-tête, même pied.
    expect(h).toContain('class="swotc-grille"');
    expect(texte(h)).toContain('Processus PR2 → Analyse SW1');
  });

  it('processus sans analyse : la matrice s’affiche dès qu’une fiche y figure, sans « Ouvrir la fiche »', () => {
    const h = rendu(matrice(), 'verre', '/pilotage/swot?processus=PR1');
    expect(h).not.toContain('swot-empty-analysis');
    expect(h).toContain('aria-label="Matrice SWOT PR1"');
    expect(texte(quadrant(h, 'O'))).toContain('Opportunités 2 éléments');
    expect(texte(quadrant(h, 'O'))).toContain('Constat : Piste fictive');
    expect(texte(quadrant(h, 'O'))).toContain('Enjeu : Enjeu fictif favorable');
    expect(texte(quadrant(h, 'S'))).toContain('Aucun élément renseigné.');
    const entete = h.slice(
      h.indexOf('class="swotc-entete"'),
      h.indexOf('</header>', h.indexOf('class="swotc-entete"')),
    );
    expect(texte(entete)).not.toContain('Ouvrir la fiche');
    expect(texte(h)).toContain('Processus PR1 Analyse qualitative');
    expect(texte(h)).not.toContain('→ Analyse');
  });

  it('processus sans fiche ni analyse : message habituel', () => {
    const h = rendu(matrice(), 'verre', '/pilotage/swot?processus=PR3');
    expect(h).toContain('swot-empty-analysis');
    expect(texte(h)).toContain('Aucune analyse SWOT rattachée à PR3');
  });

  it('autres styles : ni fiches, ni mention « saisi » (rendu inchangé)', () => {
    const h = rendu(matrice(), 'sage');
    expect(h).not.toContain('swotc-fiche');
    expect(h).not.toContain('swotc-saisi');
    expect(texte(quadrant(h, 'S'))).toContain('Forces 1 élément');
    expect(texte(h)).not.toContain('Taux fictif atteint');
  });

  it('l’écran des objectifs et indicateurs ouvre la fiche demandée par « ?fiche= »', () => {
    const source = lire('../src/pilotage/ObjectifsProcessus.tsx');
    expect(source).toContain("params.get('fiche')");
    expect(source).toContain("p.delete('fiche')");
  });
});

describe('PESTEL : enjeux seulement, sens et risques liés (registre des enjeux)', () => {
  const vue = regrouperPestel(
    [
      {
        ref: 'issue:a',
        label: 'Loi fictive',
        nature: 'ext',
        description: '',
        processus: [],
        facteur: 'legal',
        source: 'enjeu',
        sens: 'defavorable',
        fiches: [
          {
            ref: `object:${R1}`,
            intitule: 'Risque fictif lié',
            source: 'risque',
            lien: `/pilotage/risques?perimetre=${P}&ouvrir=${R1}`,
          },
          {
            ref: `object:${C1}`,
            intitule: 'Piste fictive liée',
            source: 'piste',
            lien: `/pilotage/amelioration?perimetre=${P}&ouvrir=${C1}`,
          },
        ],
      },
      {
        ref: 'issue:b',
        label: 'Marché fictif',
        nature: 'ext',
        description: '',
        processus: [],
        facteur: 'legal',
        source: 'enjeu',
        sens: null,
      },
      {
        ref: `swot:${C1}:T:0`,
        label: 'Menace fictive saisie',
        nature: 'ext',
        description: '',
        processus: [],
        facteur: null,
        source: 'saisi',
      },
    ],
    PESTEL_PAR_DEFAUT.map((f) => ({ ...f })),
  );
  const studio = (modifiable: boolean, style: 'verre' | 'sage' = 'verre') =>
    renderToStaticMarkup(
      createElement(
        QueryClientProvider,
        { client: client(style) },
        createElement(
          MantineProvider,
          null,
          createElement(
            MemoryRouter,
            { initialEntries: ['/pilotage/pestel?facteur=legal'] },
            createElement(SessionProvider, {
              fallback: 'Session absente',
              children: createElement(PestelStudio, {
                smsi: P,
                vue,
                processus: new Map(),
                modifiable,
                enCours: false,
                onClasser: async () => true,
              }),
            }),
          ),
        ),
      ),
    );

  it('sens : réglable pour un enjeu du contexte, celui du quadrant pour une ligne saisie d’un SWOT', () => {
    const [loi, marche] = vue.parFacteur.find((f) => f.facteur.id === 'legal')!.enjeux;
    const saisie = vue.nonClasses[0]!;
    expect(sensReglable(loi!)).toBe(true);
    expect(sensReglable(saisie)).toBe(false);
    expect(sensAffiche(loi!)).toBe('defavorable');
    expect(sensAffiche(marche!)).toBeNull();
    expect(sensAffiche(saisie)).toBe('defavorable');
    expect(OPTIONS_SENS).toEqual([
      { value: 'favorable', label: 'Favorable' },
      { value: 'defavorable', label: 'Défavorable' },
    ]);
  });

  it('liste du facteur : chaque enjeu s’ouvre dans le registre ; « N risques liés » sous l’enjeu qui en a', () => {
    const h = studio(false);
    const liste = h.slice(
      h.indexOf('class="pestel-focus-list"'),
      h.indexOf('</ul>', h.indexOf('class="pestel-focus-list"')),
    );
    expect(texte(liste)).toContain('Loi fictive : ouvrir dans le registre');
    expect(texte(liste)).toContain('1 risque et 1 piste de progrès liés : Loi fictive');
    // Sans risque lié, rien n'est ajouté à la liste épurée.
    expect(texte(liste)).not.toContain('Relier des risques');
    expect(liste.match(/class="pestel-fiches-liees"/g)).toHaveLength(1);
    // Plus aucun risque ni aucune piste listé comme un enjeu.
    expect(liste).not.toContain('data-source="risque"');
    expect(liste).not.toContain('/pilotage/risques');
  });

  it('registre : « Sens » à côté de « Classement » pour qui peut modifier ; rattachement depuis la ligne', () => {
    const h = studio(true);
    const registre = h.slice(h.indexOf('class="pestel-registry"'));
    expect(registre).toContain('aria-label="Facteur de l’enjeu Loi fictive dans le registre"');
    expect(decode(registre)).toContain('aria-label="Sens de l’enjeu Loi fictive dans le registre"');
    expect(decode(registre)).toContain('aria-label="Sens de l’enjeu Marché fictif dans le registre"');
    expect(decode(registre)).toContain('value="Défavorable"');
    expect(decode(registre)).toContain('placeholder="Non renseigné"');
    expect(texte(registre)).toContain('1 risque et 1 piste de progrès liés : Loi fictive');
    expect(texte(registre)).toContain('Relier des risques : Marché fictif');
    // Ligne saisie d'un SWOT : le sens de son quadrant, sans liste.
    expect(decode(registre)).not.toContain('Sens de l’enjeu Menace fictive saisie');
    expect(texte(registre)).toContain('Sens : Défavorable');
  });

  it('lecture seule : sens affiché sans liste, aucune invitation à relier', () => {
    const h = studio(false);
    const registre = h.slice(h.indexOf('class="pestel-registry"'));
    expect(decode(registre)).not.toContain('aria-label="Sens de l’enjeu');
    expect(texte(registre)).toContain('Sens : Défavorable');
    expect(texte(registre)).toContain('Sens : Sens non renseigné');
    expect(texte(registre)).not.toContain('Relier des risques');
    expect(texte(registre)).toContain('1 risque et 1 piste de progrès liés : Loi fictive');
  });

  it('autres styles : registre inchangé, ni sens ni risques liés (comme le SWOT construit depuis les fiches)', () => {
    const h = studio(true, 'sage');
    expect(decode(h)).toContain('aria-label="Facteur de l’enjeu Loi fictive dans le registre"');
    expect(decode(h)).not.toContain('Sens de l’enjeu');
    expect(h).not.toContain('pestel-fiches-liees');
  });

  it('l’adresse « ?enjeu= » ouvre le registre sur la ligne de l’enjeu, puis le paramètre est retiré', () => {
    const source = lire('../src/pilotage/PestelStudio.tsx');
    expect(source).toContain("params.get('enjeu')");
    expect(source).toContain("suite.delete('enjeu')");
    expect(source).toContain('ouvrirRegistre({ enjeu: enjeuDemande })');
  });
});

describe('troisième lot (29/11/2026) : enjeux internes, rail de tous les processus', () => {
  const SYNTHESE: SwotSynthese = {
    tronque: false,
    processus: [
      { ref: 'legacy:processes:PR1', quadrants: { S: 1, W: 0, O: 2, T: 0 } },
      { ref: 'legacy:processes:PR2', quadrants: { S: 2, W: 1, O: 0, T: 3 } },
      { ref: 'legacy:processes:PR3', quadrants: { S: 0, W: 0, O: 0, T: 0 } },
    ],
  };

  it('repère d’un processus non affiché : quadrants de la synthèse ; SWOT vide ou synthèse absente : rien', () => {
    expect(pastillesSynthese(SYNTHESE, 'legacy:processes:PR1')).toEqual({ S: true, W: false, O: true, T: false });
    expect(pastillesSynthese(SYNTHESE, 'legacy:processes:PR3')).toBeNull();
    expect(pastillesSynthese(undefined, 'legacy:processes:PR1')).toBeNull();
    expect(
      libelleIndicateur({ type: 'pastilles', synthese: true, pastilles: { S: true, W: false, O: true, T: false } }),
    ).toBe('SWOT du processus : Forces, Opportunités renseignés ; Faiblesses, Menaces vides');
  });

  it('rail : le processus sans analyse reçoit ses pastilles de la synthèse groupée ; l’affiché garde les siennes', () => {
    const h = rendu(matrice(), 'verre', '/pilotage/swot?processus=PR2', SYNTHESE);
    expect(h).toContain('aria-label="SWOT du processus : Forces, Opportunités renseignés ; Faiblesses, Menaces vides"');
    expect(h).toContain('aria-label="Analyse affichée : Forces, Faiblesses, Menaces renseignés ; Opportunités vides"');
    // PR3 : rien dans son SWOT, le rail garde « aucune ».
    expect(texte(h)).toContain('aucune');
    // Sans synthèse, le repère de PR1 reste celui des analyses.
    expect(rendu(matrice(), 'verre', '/pilotage/swot?processus=PR2')).not.toContain('SWOT du processus :');
  });

  it('registre (Verre) : enjeu interne avec « Sens » et risques liés, sans « Classement »', () => {
    const vue = regrouperPestel(
      [
        {
          ref: 'issue:e',
          label: 'Loi fictive',
          nature: 'ext',
          description: '',
          processus: [],
          facteur: 'legal',
          sens: null,
        },
        {
          ref: 'issue:i',
          label: 'Culture fictive',
          nature: 'int',
          description: '',
          processus: [],
          facteur: null,
          sens: 'favorable',
          fiches: [
            {
              ref: `object:${R1}`,
              intitule: 'Risque fictif interne',
              source: 'risque',
              lien: `/pilotage/risques?perimetre=${P}&ouvrir=${R1}`,
            },
          ],
        },
      ],
      PESTEL_PAR_DEFAUT.map((f) => ({ ...f })),
    );
    const h = renderToStaticMarkup(
      createElement(
        QueryClientProvider,
        { client: client('verre') },
        createElement(
          MantineProvider,
          null,
          createElement(
            MemoryRouter,
            { initialEntries: ['/pilotage/pestel?facteur=legal'] },
            createElement(SessionProvider, {
              fallback: 'Session absente',
              children: createElement(PestelStudio, {
                smsi: P,
                vue,
                processus: new Map(),
                modifiable: true,
                enCours: false,
                onClasser: async () => true,
              }),
            }),
          ),
        ),
      ),
    );
    const registre = decode(h.slice(h.indexOf('class="pestel-registry"')));
    expect(texte(registre)).toContain('Registre complet 2');
    expect(registre).toContain('aria-label="Sens de l’enjeu Culture fictive dans le registre"');
    expect(registre).not.toContain('aria-label="Facteur de l’enjeu Culture fictive dans le registre"');
    expect(texte(registre)).toContain('Interne · hors PESTEL');
    expect(texte(registre)).toContain('1 risque lié : Culture fictive');
    expect(texte(registre)).toContain('2 sur 2 enjeux');
  });
});
