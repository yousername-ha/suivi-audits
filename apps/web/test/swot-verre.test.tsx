/* SWOT par processus en vue compacte, style « Verre » (décision du RSSI du 28/11/2026) : rail des processus (repère S, W,
   O, T de l'analyse affichée, « aucune », ou nombre d'analyses), matrice au même visuel, colonne des analyses et lien vers le
   registre complet ; « Nouvelle analyse » dans l'en-tête de la page. Les autres styles gardent la disposition actuelle.
   Données fictives, rendu statique sans réseau ni base (requêtes préremplies). */
import { MantineProvider } from '@mantine/core';
import type { GrcObject, MeOut, ProcessusCartes, Rattache } from '@suivi/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { readFileSync } from 'node:fs';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { CARTES_PROCESSUS_KEY } from '../src/processus/CartesProcessus';
import { ME_KEY, SessionProvider } from '../src/session';
import { SwotMatrice } from '../src/pilotage/SwotMatrice';
import { ColonneAnalyses, IndicateurSwot, RailProcessus } from '../src/pilotage/SwotVerre';
import {
  REGISTRE_SWOT,
  detailAnalyse,
  indicateurRail,
  libelleIndicateur,
  nombreFiches,
  pastillesSwot,
  type ChoixSwot,
} from '../src/pilotage/swot-presentation';

const P = '00000000-0000-4000-8000-000000000001';
const UUID = '44444444-4444-4444-8444-444444444444';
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
/** Texte qui suit l'élément surligné (aria-current), dans un extrait du rendu. */
const apresCourant = (h: string) => texte(h.slice(h.indexOf('>', h.indexOf('aria-current="true"')) + 1));
const vides = { objectifs: [], indicateurs: [], swots: [], risques: [], fournisseurs: [] };
const rattache = (ref: string, name: string): Rattache => ({
  ref,
  id: ref.split(':').at(-1)!,
  name,
  via: 'fiche',
  lienId: null,
});
function fiche(id: string, name: string, data: Record<string, unknown>): GrcObject {
  return {
    id,
    smsiId: P,
    kind: 'swot',
    name,
    data,
    version: 3,
    createdAt: '2026-03-01T09:00:00.000Z',
    createdBy: 'compte-fictif',
    updatedAt: '2026-03-12T10:00:00.000Z',
    updatedBy: 'compte-fictif',
    legacyKey: id.startsWith('legacy:') ? 'swots' : null,
    legacyId: id.startsWith('legacy:') ? id.split(':').at(-1)! : null,
    archived: false,
  };
}
// SW1 (registre historique) : forces, faiblesses et opportunités renseignées, menaces vides.
const SW1 = fiche('legacy:swots:SW1', 'SW1', {
  date: '2026-10-12',
  author: 'Responsable fictif',
  version: '1',
  strengths: 'Équipe stable\nProcédure à jour',
  weaknesses: 'Charge en pointe',
  opportunities: 'Téléservice fictif',
  threats: '',
});
// SW2 (fiche du Pilotage) liée au même processus par une relation transverse.
const SW2 = fiche(UUID, 'SW2', { date: '2026-11-12', author: 'Auteur fictif', strengths: 'Une force' });
const CARTES = {
  types: [
    { id: 't1', code: 'Realisation', label: 'Réalisation', description: '', tint: 'bleu', rank: 1, archived: false },
    { id: 't2', code: 'Support', label: 'Support', description: '', tint: 'violet', rank: 2, archived: false },
  ],
  processus: [
    {
      id: 'PR1',
      ref: 'legacy:processes:PR1',
      name: 'Processus fictif sans analyse',
      owner: 'Direction fictive',
      family: 'Support',
      parent: '',
      purpose: '',
      rattaches: vides,
    },
    {
      id: 'PR2',
      ref: 'legacy:processes:PR2',
      name: 'Accueil fictif des usagers',
      owner: 'Responsable fictif',
      family: 'Realisation',
      parent: '',
      purpose: 'Accueillir les usagers.',
      rattaches: { ...vides, swots: [rattache('legacy:swots:SW1', 'SW1')] },
    },
    {
      id: 'PR3',
      ref: 'legacy:processes:PR3',
      name: 'Achats fictifs',
      owner: '',
      family: 'Support',
      parent: '',
      purpose: '',
      // Analyse rattachée dont la fiche n'est pas chargée par le registre : seul son nombre est connu.
      rattaches: { ...vides, swots: [rattache('legacy:swots:SW9', 'SW9')] },
    },
  ],
  candidats: vides,
} as unknown as ProcessusCartes;

function client(style: 'verre' | 'sage') {
  const qc = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
  qc.setQueryData(ME_KEY, {
    stage: 'ok',
    permissions: ['pilotage:lire', 'pilotage:modifier'],
    preferences: null,
    appearance: { theme: 'sombre', densite: 'normale', style, fenetres: 'sobres' },
  } as unknown as MeOut);
  qc.setQueryData(CARTES_PROCESSUS_KEY(P), CARTES);
  qc.setQueryData(['grc', P, 'swot-processus-natifs'], []);
  qc.setQueryData(
    ['grc', P, 'links', 'legacy:processes:PR2'],
    [{ other: { ref: `object:${UUID}`, name: 'SW2', kind: 'swot' } }],
  );
  qc.setQueryData(['grc', P, 'swot-matrice', 'legacy:swots:SW1'], SW1);
  return qc;
}
const rendu = (e: ReactElement, style: 'verre' | 'sage' = 'verre', adresse = '/pilotage/swot') =>
  renderToStaticMarkup(
    createElement(
      QueryClientProvider,
      { client: client(style) },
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
const matrice = (total?: number, writable = true) =>
  createElement(SwotMatrice, {
    smsi: P,
    objects: [SW1, SW2],
    owners: [],
    writable,
    onOpen: () => undefined,
    onCreate: () => undefined,
    onHistory: () => undefined,
    total,
    children: createElement('p', null, 'Registre fictif'),
  });

describe('SWOT compact (Verre) : repère du rail', () => {
  const choix: ChoixSwot[] = [
    { ref: 'legacy:swots:SW1', name: 'SW1' },
    { ref: `object:${UUID}`, name: 'SW2' },
  ];
  const donnees = (ref: string) =>
    ref === 'legacy:swots:SW1' ? SW1.data : ref === `object:${UUID}` ? SW2.data : undefined;

  it('pastilles : allumée si le quadrant compte au moins un élément', () => {
    expect(pastillesSwot(SW1.data)).toEqual({ S: true, W: true, O: true, T: false });
    expect(pastillesSwot({})).toEqual({ S: false, W: false, O: false, T: false });
    // Colonnes historiques (listes) lues comme dans la matrice ; un champ édité vide les masque.
    expect(pastillesSwot({ T: [{ text: 'Menace' }] })).toEqual({ S: false, W: false, O: false, T: true });
    expect(pastillesSwot({ T: [{ text: 'Menace' }], threats: '' }).T).toBe(false);
  });

  it('analyse affichée du processus, sinon sa première analyse ; nombre si la fiche n’est pas chargée', () => {
    expect(indicateurRail(choix, `object:${UUID}`, donnees)).toEqual({
      type: 'pastilles',
      pastilles: { S: true, W: false, O: false, T: false },
    });
    expect(indicateurRail(choix, 'object:inconnue', donnees)).toEqual({
      type: 'pastilles',
      pastilles: { S: true, W: true, O: true, T: false },
    });
    expect(indicateurRail(choix, undefined, () => undefined)).toEqual({ type: 'nombre', nombre: 2 });
    expect(indicateurRail([], undefined, donnees)).toEqual({ type: 'aucune' });
    // Rattachements inconnus sans requête de plus (processus natif autre que celui affiché) : aucun repère.
    expect(indicateurRail(null, undefined, donnees)).toBeNull();
  });

  it('libellés lus par les aides techniques', () => {
    expect(libelleIndicateur({ type: 'pastilles', pastilles: pastillesSwot(SW1.data) })).toBe(
      'Analyse affichée : Forces, Faiblesses, Opportunités renseignés ; Menaces vides',
    );
    expect(libelleIndicateur({ type: 'pastilles', pastilles: { S: true, W: true, O: true, T: true } })).toBe(
      'Analyse affichée : quatre quadrants renseignés',
    );
    expect(libelleIndicateur({ type: 'pastilles', pastilles: pastillesSwot({}) })).toBe(
      'Analyse affichée : aucun quadrant renseigné',
    );
    expect(libelleIndicateur({ type: 'nombre', nombre: 1 })).toBe('1 analyse SWOT');
    expect(libelleIndicateur({ type: 'nombre', nombre: 3 })).toBe('3 analyses SWOT');
    expect(libelleIndicateur({ type: 'aucune' })).toBe('Aucune analyse SWOT');
    expect(libelleIndicateur(null)).toBe('');
  });

  it('ligne d’une analyse (date et auteur) et nombre de fiches du registre', () => {
    expect(detailAnalyse(SW1.data)).toBe('12/10/2026 · Responsable fictif');
    expect(detailAnalyse({ date: '2026-11-12' })).toBe('12/11/2026');
    expect(detailAnalyse({ author: '  ' })).toBe('');
    expect(detailAnalyse(undefined)).toBe('');
    expect(nombreFiches(0)).toBe('0 fiche');
    expect(nombreFiches(1)).toBe('1 fiche');
    expect(nombreFiches(6)).toBe('6 fiches');
  });
});

describe('SWOT compact (Verre) : rail et colonne', () => {
  it('rail : processus choisi surligné, repères, entrée des analyses du registre', () => {
    const h = renderToStaticMarkup(
      createElement(
        MantineProvider,
        null,
        createElement(RailProcessus, {
          processus: [
            { ref: 'a', code: 'PR1', nom: 'Premier fictif', type: 'Support', indicateur: { type: 'aucune' } },
            {
              ref: 'b',
              code: 'PR2',
              nom: 'Second fictif',
              type: '',
              indicateur: { type: 'pastilles', pastilles: { S: true, W: false, O: true, T: false } },
            },
            {
              ref: 'c',
              code: 'PR3',
              nom: 'Troisième fictif',
              type: 'Pilotage',
              indicateur: { type: 'nombre', nombre: 2 },
            },
          ],
          actif: 'b',
          onChoisir: () => undefined,
        }),
      ),
    );
    expect(h).toContain('<nav class="swotc-rail" aria-label="Choisir un processus">');
    expect(texte(h)).toContain('Processus · 3');
    expect(h.match(/aria-current="true"/g)).toHaveLength(1);
    expect(apresCourant(h)).toMatch(/^PR2 Second fictif/);
    expect(h).toMatch(/data-key="S" data-allumee="oui"/);
    expect(h).toMatch(/data-key="W" data-allumee="non"/);
    expect(h).toMatch(/data-key="O" data-allumee="oui"/);
    expect(h).toMatch(/data-key="T" data-allumee="non"/);
    expect(h).toContain(
      'role="img" aria-label="Analyse affichée : Forces, Opportunités renseignés ; Faiblesses, Menaces vides"',
    );
    expect(texte(h)).toContain('PR1 Premier fictif Support aucune analyse SWOT');
    expect(texte(h)).toContain('PR3 Troisième fictif Pilotage 2 analyses SWOT');
    expect(texte(h)).toContain('Analyses du registre Sans processus choisi');
    // Type absent : pas de ligne vide.
    expect(h).not.toMatch(/swotc-processus-type">\s*</);
  });

  it('rail : l’entrée des analyses du registre est surlignée quand aucun processus n’est choisi', () => {
    const h = renderToStaticMarkup(
      createElement(RailProcessus, { processus: [], actif: REGISTRE_SWOT, onChoisir: () => undefined }),
    );
    expect(apresCourant(h)).toMatch(/^Analyses du registre/);
  });

  it('colonne : analyse affichée surlignée, décisions seulement avec une analyse, lien vers le registre', () => {
    const colonne = (onDecisions?: () => void, total?: number) =>
      renderToStaticMarkup(
        createElement(ColonneAnalyses, {
          titre: 'Les analyses de ce processus',
          analyses: [
            { ref: 'x', nom: 'SW1', detail: '12/10/2026 · Responsable fictif' },
            { ref: 'y', nom: 'SW2', detail: '' },
          ],
          affichee: 'y',
          onChoisir: () => undefined,
          onDecisions,
          total,
          onRegistre: () => undefined,
        }),
      );
    const h = colonne(() => undefined, 6);
    expect(h).toContain('aria-label="Analyses et registre"');
    expect(texte(h)).toContain('Les analyses de ce processus · 2');
    expect(apresCourant(h)).toMatch(/^SW2/);
    expect(texte(h)).toContain('SW1 12/10/2026 · Responsable fictif');
    expect(texte(h)).toContain('Décisions et réalisations');
    expect(texte(h)).toContain('Registre des analyses 6 fiches · plus bas');
    const sans = colonne(undefined, undefined);
    expect(texte(sans)).not.toContain('Décisions et réalisations');
    expect(texte(sans)).toContain('Registre des analyses Plus bas');
    expect(
      texte(
        renderToStaticMarkup(
          createElement(ColonneAnalyses, {
            titre: 'Les analyses de ce processus',
            analyses: [],
            affichee: undefined,
            onChoisir: () => undefined,
            total: 0,
            onRegistre: () => undefined,
          }),
        ),
      ),
    ).toContain('Les analyses de ce processus · 0 Aucune analyse. Registre des analyses 0 fiche · plus bas');
  });

  it('repère vide : rien n’est rendu', () => {
    expect(renderToStaticMarkup(createElement(IndicateurSwot, { indicateur: null }))).toBe('');
  });
});

describe('SWOT par processus : rendu selon le style', () => {
  it('réserve les actions de ligne aux utilisateurs autorisés à modifier une analyse', () => {
    const lecture = rendu(matrice(4, false));
    const edition = rendu(matrice(4));
    for (const nom of ['Ajouter · Forces', 'Modifier · Forces · 1', 'Supprimer · Forces · 1']) {
      expect(lecture).not.toContain(nom);
      expect(edition).toContain(nom);
    }
  });

  it('Verre : rail, matrice au même visuel avec son en-tête sur une ligne, colonne et registre dessous', () => {
    const h = rendu(matrice(4));
    expect(h).toContain('class="swot-studio swotc"');
    expect(h).toContain('class="swotc-grille"');
    // Ni carte « Processus rattaché », ni liste « Choisir un processus », ni bouton « Nouvelle analyse » dans la vue.
    expect(h).not.toContain('swot-process-hero');
    expect(h).not.toContain('swot-commandes');
    expect(h).not.toContain('swot-analysis-strip');
    expect(texte(h)).not.toContain('Nouvelle analyse');
    // Rail : PR2 (premier processus doté d'une analyse) surligné, ses pastilles ; PR1 « aucune » ; PR3 : nombre.
    expect(apresCourant(h)).toMatch(/^PR2 Accueil fictif des usagers Réalisation/);
    expect(h).toContain('aria-label="Analyse affichée : Forces, Faiblesses, Opportunités renseignés ; Menaces vides"');
    expect(texte(h)).toContain('PR1 Processus fictif sans analyse Support aucune analyse SWOT');
    expect(texte(h)).toContain('PR3 Achats fictifs Support 1 analyse SWOT');
    // En-tête de la matrice : repère et type, nom, pilote, analyse affichée (deux analyses), menu des actions.
    const entete = h.slice(
      h.indexOf('>', h.indexOf('class="swotc-entete"')) + 1,
      h.indexOf('</header>', h.indexOf('class="swotc-entete"')),
    );
    expect(texte(entete)).toMatch(/^PR2 · Réalisation Accueil fictif des usagers Pilote : Responsable fictif/);
    expect(entete).toContain('aria-label="Analyse affichée"');
    expect(texte(entete)).not.toContain('Ouvrir la fiche');
    expect(entete).toContain('aria-label="Actions de l’analyse"');
    expect(h.indexOf('class="swotc-entete"')).toBeGreaterThan(h.indexOf('class="swot-matrix-surface"'));
    // Matrice : mêmes quadrants, axes, lettre en filigrane et cercle du processus ; liste parcourable au clavier.
    for (const extrait of [
      'swot-plan',
      'swot-sector-letter',
      'swot-process-hub',
      'Environnement interne',
      'Environnement externe',
      'aria-label="PR2 Processus, ouvrir le résumé : Accueil fictif des usagers"',
      'aria-label="Lire les forces"',
    ])
      expect(h).toContain(extrait);
    expect(h).toContain('<ul tabindex="0" aria-label="Éléments : forces">');
    expect(texte(h)).toContain('Processus PR2 → Analyse SW1 · 12/10/2026 / Version 1 · Auteur : Responsable fictif');
    // Colonne : deux analyses (fiche et relation), l'affichée surlignée, détails des fiches chargées, registre.
    const colonne = h.slice(h.indexOf('aria-label="Analyses et registre"'));
    expect(texte(colonne)).toContain('Les analyses de ce processus · 2');
    expect(texte(colonne)).toContain('SW1 12/10/2026 · Responsable fictif SW2 12/11/2026 · Auteur fictif');
    expect(apresCourant(colonne)).toMatch(/^SW1/);
    expect(texte(colonne)).toContain('Décisions et réalisations');
    expect(texte(colonne)).toContain('Registre des analyses 4 fiches · plus bas');
    // Registre complet conservé dessous.
    expect(texte(h)).toContain('Registre complet des analyses SWOT Registre fictif');
  });

  it('Verre, analyses du registre : entrée du rail surlignée, matrice sans processus', () => {
    const h = rendu(matrice(4), 'verre', `/pilotage/swot?processus=${REGISTRE_SWOT}`);
    expect(apresCourant(h)).toMatch(/^Analyses du registre/);
    expect(texte(h)).toContain('Analyses du registre Toutes les analyses accessibles');
    expect(texte(h)).toContain('Les analyses chargées · 2');
  });

  it('autres styles : disposition actuelle inchangée (carte du processus, listes de choix, bandeau des analyses)', () => {
    const h = rendu(matrice(4), 'sage');
    expect(h).toContain('class="swot-studio swot-vue"');
    expect(h).toContain('swot-process-hero');
    expect(h).toContain('swot-analysis-strip');
    expect(texte(h)).toContain('Choisir un processus');
    expect(texte(h)).toContain('Analyse affichée');
    // Décision du RSSI du 09/12/2026 : le bouton d'ajout s'appelle « Ajouter une analyse SWOT » dans tous les styles.
    expect(texte(h)).toContain('Ajouter une analyse SWOT');
    expect(texte(h)).toContain('Analyse SWOT · SW1');
    expect(h).not.toContain('swotc');
    expect(h).toContain('<ul>');
    expect(h).not.toContain('tabindex="0" aria-label="Éléments');
  });

  it('« Nouvelle analyse » : bouton principal violet de l’en-tête de page, en Verre et sur la page SWOT seulement', () => {
    const page = lire('../src/pages/Pilotage.tsx');
    expect(page).toContain("verre = useMe().appearance.style === 'verre'");
    const bloc = page.slice(
      page.indexOf('const nouvelleAnalyse ='),
      page.indexOf('return (', page.indexOf('const nouvelleAnalyse =')),
    );
    expect(bloc).toMatch(/verre &&\s+section === 'swot' &&\s+allowed &&/);
    expect(bloc).toContain("can(GRC_MODULES.swot, 'modifier')");
    expect(bloc).toContain('<Button variant="filled"');
    expect(bloc).toContain("onClick={() => create('swot')}");
    // Décision du RSSI du 09/12/2026 : libellé harmonisé avec les autres ajouts, dans l'en-tête comme dans la matrice.
    expect(bloc).toContain('Ajouter une analyse SWOT');
    const matrice = lire('../src/pilotage/SwotMatrice.tsx');
    expect(matrice).toContain('Ajouter une analyse SWOT');
    for (const source of [page, matrice]) expect(source).not.toContain('Nouvelle analyse SWOT');
    // Sans sélecteur ni bouton, l'en-tête reste sans groupe d'actions (autres pages inchangées).
    expect(page).toContain('(selecteurPerimetre || nouvelleAnalyse) && (');
  });
});
