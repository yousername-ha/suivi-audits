/* PESTEL des enjeux externes en vue compacte, style « Verre » (décisions du RSSI du 29/11/2026) : même grille que le SWOT par
   processus compact ; rail des facteurs à gauche, constellation en grand et cliquable au centre (avec l'alerte ambre des
   enjeux à classer, qui ouvre le registre filtré), enjeux du facteur choisi à droite (épurés, sans classement : il se fait
   dans le registre) puis les accès. Pictogramme « Économique » redessiné pour tous les styles. Les autres styles gardent
   la disposition actuelle. Données fictives, rendu statique sans réseau ni base (session préremplie). */
import { MantineProvider } from '@mantine/core';
import { PESTEL_PAR_DEFAUT, regrouperPestel, type EnjeuPestel, type MeOut } from '@suivi/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { ME_KEY, SessionProvider } from '../src/session';
import { PestelStudio } from '../src/pilotage/PestelStudio';
import { NON_CLASSE, optionsClassement } from '../src/pilotage/pestel-presentation';

const lire = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const decode = (h: string) =>
  h
    .replace(/&#x27;/g, '’')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&');
const texte = (h: string) =>
  decode(h)
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
/** Extrait du rendu, de la balise ouvrante qui porte `marque` à la fin de l'élément (même nom de balise). */
function bloc(h: string, marque: string) {
  const debut = h.lastIndexOf('<', h.indexOf(marque));
  const nom = /^<([a-z0-9]+)/.exec(h.slice(debut))![1]!;
  const motif = new RegExp(`<${nom}[\\s>]|</${nom}>`, 'g');
  motif.lastIndex = debut;
  let profondeur = 0;
  for (let m = motif.exec(h); m; m = motif.exec(h)) {
    profondeur += m[0].startsWith('</') ? -1 : 1;
    if (!profondeur) return h.slice(debut, m.index + m[0].length);
  }
  throw new Error(`Élément non fermé : ${marque}`);
}

const enjeu = (ref: string, label: string, facteur: string | null, nature: 'ext' | 'int' = 'ext'): EnjeuPestel => ({
  ref,
  label,
  nature,
  description: `Description fictive de ${label}`,
  processus: ['PR1'],
  facteur,
});
const VUE = regrouperPestel(
  [
    enjeu('issue:a', 'Loi fictive', 'legal'),
    enjeu('issue:b', 'Norme fictive', 'legal'),
    enjeu('issue:c', 'Panne fictive', 'technologique'),
    enjeu('issue:d', 'Enjeu fictif à classer', null),
    enjeu('issue:i', 'Culture fictive', null, 'int'),
  ],
  PESTEL_PAR_DEFAUT.map((f) => ({ ...f })),
);

function rendu(style: 'verre' | 'sage', modifiable = true, adresse = '/pilotage/pestel?facteur=legal', vue = VUE) {
  const qc = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
  qc.setQueryData(ME_KEY, {
    stage: 'ok',
    permissions: ['pilotage:lire', 'pilotage:modifier'],
    preferences: null,
    appearance: { theme: 'sombre', densite: 'normale', style, fenetres: 'sobres' },
  } as unknown as MeOut);
  return renderToStaticMarkup(
    createElement(
      QueryClientProvider,
      { client: qc },
      createElement(
        MantineProvider,
        null,
        createElement(
          MemoryRouter,
          { initialEntries: [adresse] },
          createElement(SessionProvider, {
            fallback: 'Session absente',
            children: createElement(PestelStudio, {
              vue,
              processus: new Map([['PR1', 'Processus fictif']]),
              modifiable,
              enCours: false,
              onClasser: async () => true,
            }),
          }),
        ),
      ),
    ),
  );
}

const EURO = 'M18 6.2a6.5 6.5 0 1 0 0 11.6M5.5 10.25H14M5.5 13.75H14',
  EURO_ANCIEN = 'M18 5a7 7 0 1 0 0 14M3 10h11M3 14h10';

describe('PESTEL compact (Verre) : grille du SWOT', () => {
  const h = rendu('verre');

  it('même grille que le SWOT compact : rail, constellation au centre, colonne ; registre complet dessous', () => {
    expect(h).toContain('class="pestel-studio swotc pestelc"');
    const grille = bloc(h, 'class="swotc-grille"');
    const rail = grille.indexOf('<nav class="swotc-rail" aria-label="Choisir un facteur">'),
      centre = grille.indexOf('class="swotc-centre"'),
      colonne = grille.indexOf('class="swotc-colonne pestelc-colonne" aria-label="Enjeux du facteur et accès"');
    expect(rail).toBeGreaterThan(-1);
    expect(centre).toBeGreaterThan(rail);
    expect(colonne).toBeGreaterThan(centre);
    expect(grille).not.toContain('pestel-registry');
    expect(bloc(h, 'class="pestel-registry"')).toContain('hidden=""');
  });

  it('écran allégé : ni bande des tuiles, ni encadré « À classer », ni barre P É S T E L, ni textes en double', () => {
    for (const absent of [
      'pestel-overview',
      'pestel-unclassified',
      'pestel-factor-legend',
      'pestel-graph-caption',
      'pestel-factor-dot',
      'pestelc-ensemble',
      'pestelc-chiffres',
      '<details',
      'pestel-methodology',
    ])
      expect(h, absent).not.toContain(absent);
    for (const texteAbsent of [
      'Une vue d’ensemble, six perspectives',
      'Sélectionnez un facteur',
      'Enjeux externes du contexte de l’organisation',
      'Le PESTEL n’est pas exigé',
      'À compléter',
    ])
      expect(texte(h), texteAbsent).not.toContain(texteAbsent);
  });

  it('rail des facteurs : pictogramme, nom et nombre ; facteur choisi surligné comme le processus du SWOT', () => {
    const rail = bloc(h, 'class="swotc-rail"');
    expect(texte(rail)).toBe(
      'Facteurs · 6 Politique 0 enjeu Économique 0 enjeu Social 0 enjeu Technologique 1 enjeu Environnemental 0 enjeu Légal 2 enjeux',
    );
    expect(rail.match(/aria-current="true"/g)).toHaveLength(1);
    expect(texte(rail.slice(rail.indexOf('>', rail.indexOf('aria-current="true"')) + 1))).toMatch(/^Légal 2 enjeux/);
    expect(rail.match(/class="swotc-processus" data-tone="/g)).toHaveLength(6);
  });

  it('centre : la constellation d’origine en grand, cliquable et synchronisée avec le rail', () => {
    const scene = bloc(h, 'class="pestel-stage pestelc-scene"');
    expect(texte(bloc(scene, '<header'))).toBe('Vue d’ensemble 1');
    expect(scene).toContain('class="pestel-connections"');
    expect(scene).toContain('class="pestel-context-hub" role="img" aria-label="4 enjeux externes"');
    expect(texte(scene)).toContain('4 Enjeux externes');
    expect(scene.match(/class="pestel-factor-node"/g)).toHaveLength(6);
    expect(texte(scene)).toContain('2 Légal');
    expect(scene).toContain('aria-label="Légal, 2 enjeux"');
    // Le même facteur est pressé dans la constellation et surligné dans le rail.
    expect(scene.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(scene).toMatch(/data-factor="legal" data-tone="legal" data-index="5" aria-pressed="true"/);
  });

  it('alerte des enjeux à classer : en haut à droite du centre, triangle ambre et nombre, libellé explicite ; absente à zéro', () => {
    const alerte = bloc(bloc(h, 'class="pestelc-scene-entete"'), 'class="pestelc-alerte"');
    expect(alerte).toContain('aria-label="1 enjeu à classer : ouvrir les fiches à compléter"');
    expect(alerte).toContain('class="pestel-icon"');
    expect(texte(alerte)).toBe('1');
    expect(h.match(/class="pestelc-alerte"/g)).toHaveLength(1);
    const tout = regrouperPestel(
      [enjeu('issue:a', 'Loi fictive', 'legal')],
      PESTEL_PAR_DEFAUT.map((f) => ({ ...f })),
    );
    expect(rendu('verre', true, '/pilotage/pestel', tout)).not.toContain('pestelc-alerte');
  });

  it('droite : enjeux du facteur choisi épurés, sans liste « Classement », un clic ouvre la ligne du registre ; accès', () => {
    const colonne = bloc(h, 'class="swotc-colonne pestelc-colonne"');
    const focus = bloc(colonne, 'class="pestel-factor-focus"');
    expect(texte(bloc(focus, '<header'))).toBe('Légal 2 enjeux');
    expect(focus).toContain('<ul class="pestel-focus-list">');
    expect(focus.match(/class="pestel-focus-issue pestelc-enjeu"/g)).toHaveLength(2);
    expect(texte(focus)).toContain(
      'Loi fictive : ouvrir dans le registre Description fictive de Loi fictive PR1 Processus fictif',
    );
    expect(focus).not.toContain('Classement');
    expect(focus).not.toContain('aria-label="Facteur de l’enjeu');
    // Le classement reste faisable : dans la ligne du registre.
    expect(bloc(h, 'class="pestel-registry"')).toContain(
      'aria-label="Facteur de l’enjeu Loi fictive dans le registre"',
    );
    const acces = [
      ...colonne.matchAll(/<button type="button" class="swotc-bloc swotc-registre pestelc-acces"[^>]*>/g),
    ].map((m) => m[0]);
    expect(acces).toHaveLength(3);
    expect(acces[0]).toContain('aria-pressed="false"');
    expect(acces[1]).toContain('aria-pressed="false"');
    expect(focus).toContain('aria-label="Ajouter un enjeu · Légal"');
    expect(focus).toContain('aria-label="Déclasser · Loi fictive"');
    expect(focus).toContain('aria-label="Modifier · Loi fictive"');
    expect(acces[2]).toMatch(/aria-expanded="false" aria-controls="[^"]+"/);
    // Le registre compte aussi l'enjeu interne (décision du RSSI du 29/11/2026) : 4 externes et 1 interne.
    expect(texte(colonne)).toContain(
      'Enjeux internes · 1 Comprendre cette lecture Registre des enjeux 5 fiches · plus bas',
    );
  });

  it('registre : filtre « Classement » (Non classé, puis les facteurs) en puces, dès huit enjeux comme les listes', () => {
    expect(bloc(h, 'class="pestel-registry"')).toContain('role="status"');
    const grand = regrouperPestel(
      [
        ...Array.from({ length: 6 }, (_, i) => enjeu(`issue:l${i}`, `Loi fictive ${i}`, 'legal')),
        enjeu('issue:t', 'Panne fictive', 'technologique'),
        enjeu('issue:n1', 'Premier enjeu fictif à classer', null),
        enjeu('issue:n2', 'Second enjeu fictif à classer', null),
      ],
      PESTEL_PAR_DEFAUT.map((f) => ({ ...f })),
    );
    const registre = texte(bloc(rendu('verre', true, '/pilotage/pestel', grand), 'class="pestel-registry"'));
    expect(registre).toContain('Tous 9 Non classé 2 Technologique 1 Légal 6');
    expect(texte(bloc(rendu('sage', true, '/pilotage/pestel', grand), 'class="pestel-registry"'))).not.toContain(
      'Non classé 2',
    );
    expect(optionsClassement(VUE).slice(0, 1)).toEqual([{ value: NON_CLASSE, label: 'Non classé', compte: 1 }]);
    expect(optionsClassement(VUE).map((o) => o.compte)).toEqual([1, 0, 0, 0, 1, 0, 2]);
  });

  it('pictogramme « Économique » redessiné dans tous les styles ; l’ancien tracé a disparu', () => {
    const eco = rendu('verre', true, '/pilotage/pestel?facteur=economique');
    // Rail, constellation, en-tête du panneau et message du facteur sans enjeu.
    expect(eco.split(`d="${EURO}"`).length - 1).toBe(4);
    const sage = rendu('sage', true, '/pilotage/pestel?facteur=economique');
    // Constellation, en-tête du panneau et message du facteur sans enjeu.
    expect(sage.split(`d="${EURO}"`).length - 1).toBe(3);
    for (const r of [eco, sage]) expect(r).not.toContain(EURO_ANCIEN);
    expect(lire('../src/pilotage/PestelStudio.tsx')).not.toContain(EURO_ANCIEN);
  });

  it('lecture seule : aucune liste de classement, mêmes zones', () => {
    const lecture = rendu('verre', false);
    expect(lecture).not.toContain('aria-label="Facteur de l’enjeu');
    expect(lecture).not.toContain('Ajouter un enjeu ·');
    expect(lecture).not.toContain('Déclasser ·');
    expect(lecture).not.toContain('Modifier ·');
    expect(lecture).toContain('class="pestelc-alerte"');
    expect(texte(bloc(lecture, 'class="pestel-registry"'))).toContain('Non classé');
  });

  it('source : hauteur de l’écran jusqu’au bas de la page, consultation et rattachement sans fenêtre supplémentaire', () => {
    const src = lire('../src/pilotage/PestelStudio.tsx');
    expect(src).toContain("verre = useMe().appearance.style === 'verre'");
    expect(src).toContain('useHauteurRestante<HTMLDivElement>(verre, true)');
    expect(src).not.toContain('<Modal');
    expect(lire('../src/pilotage/PestelFiches.tsx')).not.toContain('<Modal');
    expect(src).toContain('<section className="pestel-internal-shelf" aria-label="Enjeux internes">');
    expect(src).toContain('<aside className="pestel-methodology" aria-label="À propos de la lecture PESTEL">');
    expect(src).not.toMatch(/style=\{|dangerouslySetInnerHTML/);
    const hook = lire('../src/components/useHauteurRestante.ts');
    expect(hook).toContain('useHauteurRestante<T extends HTMLElement>(actif: boolean, jusquAuBas = false)');
    expect(hook).toContain("const zone = jusquAuBas ? el.closest('.app-main') : null;");
  });
});

describe('PESTEL : autres styles inchangés', () => {
  it('disposition actuelle : barre, tuiles, scène et barre des facteurs, encadré, pli des internes, note', () => {
    const h = rendu('sage');
    expect(h).toContain('class="pestel-studio"');
    expect(h).not.toContain('pestelc');
    expect(h).not.toContain('aria-haspopup="dialog"');
    expect(h).not.toMatch(/tabindex="0" aria-label="Enjeux/);
    expect(h).toContain('<details class="pestel-internal-shelf" aria-label="Enjeux internes">');
    expect(h).toContain('<aside class="pestel-methodology" aria-label="À propos de la lecture PESTEL">');
    expect(texte(h)).toContain('Le PESTEL n’est pas exigé par la norme ISO 9001:2015');
    expect(texte(h)).toContain('À compléter Enjeux externes à classer 1');
    expect(texte(bloc(h, 'class="pestel-factor-legend"'))).toBe(
      'P Politique 0 É Économique 0 S Social 0 T Technologique 1 E Environnemental 0 L Légal 2',
    );
    // Ordre : barre d'outils, tuiles, scène (la barre des facteurs dedans), encadré, pli, registre, note.
    const ordre = [
      'class="pestel-toolbar"',
      'class="pestel-overview"',
      'class="pestel-stage"',
      'class="pestel-factor-legend"',
      'class="pestel-unclassified"',
      '<details',
      'class="pestel-registry"',
      'class="pestel-methodology"',
    ].map((m) => h.indexOf(m));
    expect(ordre.every((v) => v > -1)).toBe(true);
    expect([...ordre].sort((a, b) => a - b)).toEqual(ordre);
  });
});
