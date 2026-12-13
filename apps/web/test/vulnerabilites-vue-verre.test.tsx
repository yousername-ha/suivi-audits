/* Module Vulnérabilités, « Vue d'ensemble » en style « Verre » (critique Impeccable du 05/12/2026, constats F18, F19, F20 et
   F44) : ton sobre (pas de balayage, pas d'index de tuile ni de zéro de tête, « Situation »), radar lisible (polices de
   13 px au moins à l'écran, zones cliquables de 24 px au moins, secteurs vides non nommés), liste classée par priorité à
   la place d'un radar dont un seul secteur porte plus de 80 % des failles. Les autres styles gardent le dessin d'origine
   (vulnerabilites-vue-ensemble.test.ts). Données entièrement fictives. */
import { MantineProvider } from '@mantine/core';
import { type CibleVueDto, NIVEAUX_PRIORITE, type NiveauPriorite, type SecteurRadar } from '@suivi/shared';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  disposerRadar,
  ETIQUETTES_MAX,
  POINT_MAX,
  REGLAGE_RADAR,
  REGLAGE_RADAR_LISIBLE,
  VUE,
} from '../src/vulnerabilites/radar';
import { ListePriorites, RadarTactique, Tuiles } from '../src/vulnerabilites/VueEnsemble';
import { modeRadar, SEUIL_SECTEUR_DOMINANT } from '../src/vulnerabilites/vue-ensemble';

const { style } = vi.hoisted(() => ({ style: { verre: true } }));
vi.mock('../src/session', async (original) => ({
  ...(await original<Record<string, unknown>>()),
  useStyleVerre: () => style.verre,
}));
beforeEach(() => {
  style.verre = true;
});

const rendre = (n: ReactNode) =>
  renderToStaticMarkup(
    createElement(
      MemoryRouter,
      null,
      createElement(MantineProvider, { withCssVariables: false, withGlobalClasses: false }, n),
    ),
  );
const rien = () => undefined;

/** Échelle du radar à l'écran (largeur rendue / largeur de la viewBox), mesurée à 1440 et 1920 px de large. */
const ECHELLE_1440 = 0.92;

let numero = 0;
const cible = (niveau: NiveauPriorite, secteur: SecteurRadar): CibleVueDto => {
  numero++;
  return {
    cle: `CVE-2099-${String(10000 + numero)}`,
    cve: `CVE-2099-${String(10000 + numero)}`,
    titre: `Faille fictive ${numero}`,
    produit: null,
    secteur,
    priorite: { niveau, faits: [] },
    presences: ['detectee'],
    exploitee: false,
    exploitable: false,
    aConfirmer: false,
    gravite: 'elevee',
    epss: 0.1,
    etat: 'nouvelle',
    machines: { lisibles: 2, horsLecture: false },
    actifs: { lisibles: 0, horsLecture: false },
    produitId: null,
    fiche: null,
  };
};
const casesDe = (cibles: readonly CibleVueDto[]) => {
  const m = new Map<string, { secteur: SecteurRadar; priorite: NiveauPriorite; total: number }>();
  for (const c of cibles) {
    const k = `${c.secteur}|${c.priorite.niveau}`;
    const x = m.get(k) ?? { secteur: c.secteur, priorite: c.priorite.niveau, total: 0 };
    x.total++;
    m.set(k, x);
  }
  return [...m.values()];
};
const parPriorite = (cibles: readonly CibleVueDto[]) =>
  Object.fromEntries(NIVEAUX_PRIORITE.map((n) => [n, cibles.filter((c) => c.priorite.niveau === n).length])) as Record<
    NiveauPriorite,
    number
  >;

/** Failles réparties sur trois secteurs (aucun au-delà de 80 %), deux secteurs vides. */
const reparties = [
  ...Array.from({ length: 6 }, (_, i) => cible(i % 2 ? 'P2' : 'P1', 'web')),
  ...Array.from({ length: 8 }, (_, i) => cible(i % 3 ? 'P3' : 'P2', 'reseau')),
  ...Array.from({ length: 10 }, (_, i) => cible(i % 2 ? 'P4' : 'P3', 'systemes')),
];

describe('radar ou liste (constat F18)', () => {
  it('liste quand un secteur porte plus de 80 % des failles, radar sinon', () => {
    expect(SEUIL_SECTEUR_DOMINANT).toBe(0.8);
    expect(modeRadar(casesDe(reparties), reparties.length).mode).toBe('radar');
    const concentrees = [...Array.from({ length: 9 }, () => cible('P3', 'non_classe')), cible('P1', 'web')];
    expect(modeRadar(casesDe(concentrees), 10)).toEqual({ mode: 'liste', secteur: 'non_classe', dansLeSecteur: 9 });
    // 80 % tout juste : le radar reste.
    const limite = [
      ...Array.from({ length: 8 }, () => cible('P3', 'web')),
      cible('P1', 'reseau'),
      cible('P2', 'reseau'),
    ];
    expect(modeRadar(casesDe(limite), 10).mode).toBe('radar');
    expect(modeRadar([], 0).mode).toBe('radar');
  });

  it('liste : failles classées par priorité, chacune ouvre sa fiche, le reste renvoie au tableau', () => {
    const cibles = [...Array.from({ length: 7 }, () => cible('P2', 'non_classe')), cible('P1', 'non_classe')];
    const html = rendre(
      createElement(ListePriorites, {
        vue: { cibles: [cibles[7]!, ...cibles.slice(0, 7)], parPriorite: parPriorite(cibles), total: 8 },
        secteur: 'non_classe',
        dansLeSecteur: 8,
        onPoint: rien,
        onTableau: rien,
      }),
    );
    expect(html).toContain('Liste à la place du radar : 8 failles sur 8 dans le secteur « Non classé ».');
    const niveaux = [...html.matchAll(/pc-liste-prio__niveau pc-p--(P\d)/g)].map((m) => m[1]);
    expect(niveaux).toEqual(['P1', 'P2']);
    // Trois failles au plus par priorité, puis un renvoi vers le tableau « Cibles par priorité ».
    expect(html.match(/class="[^"]*pc-liste-prio__nom/g)).toHaveLength(1 + 3);
    expect(html).toContain('4 autres en P2 : tableau « Cibles par priorité »');
    expect(html).not.toMatch(/\sstyle=/);
  });
});

describe('radar lisible (constats F19, F20 et F44)', () => {
  const scene = disposerRadar(reparties, casesDe(reparties), ETIQUETTES_MAX, REGLAGE_RADAR_LISIBLE);

  it('réglage : textes de 13 px au moins et zones cliquables de 24 px au moins à 1440 px de large', () => {
    for (const [nom, taille] of Object.entries(REGLAGE_RADAR_LISIBLE.police))
      if (nom !== 'rapport') expect(taille * ECHELLE_1440, nom).toBeGreaterThanOrEqual(13);
    expect(2 * REGLAGE_RADAR_LISIBLE.zone * ECHELLE_1440).toBeGreaterThanOrEqual(24);
    // Zones jamais superposées : deux emplacements sont séparés d'au moins un diamètre de zone.
    expect(REGLAGE_RADAR_LISIBLE.espace).toBeGreaterThanOrEqual(2 * REGLAGE_RADAR_LISIBLE.zone);
    // Le réglage d'origine reste celui des autres styles.
    expect(REGLAGE_RADAR.zone).toBe(0);
    expect(REGLAGE_RADAR.espace).toBe(2 * POINT_MAX + 2);
  });

  it('zones des points et pastilles séparées d’au moins leur diamètre ; aucune faille perdue', () => {
    const centres = [...scene.points, ...scene.groupes];
    for (let i = 0; i < centres.length; i++)
      for (let j = i + 1; j < centres.length; j++)
        expect(Math.hypot(centres[i]!.x - centres[j]!.x, centres[i]!.y - centres[j]!.y)).toBeGreaterThanOrEqual(
          2 * REGLAGE_RADAR_LISIBLE.zone - 0.2,
        );
    expect(scene.points.length + scene.groupes.reduce((n, g) => n + g.nombre, 0)).toBe(reparties.length);
  });

  it('étiquettes des points : présentes, titre seul, dans la scène et sans chevauchement', () => {
    expect(scene.etiquettes.length).toBeGreaterThan(0);
    for (const e of scene.etiquettes) {
      expect(e.detail).toBe('');
      expect(e.boite.x).toBeGreaterThanOrEqual(VUE.x);
      expect(e.boite.x + e.boite.l).toBeLessThanOrEqual(VUE.x + VUE.l);
    }
    for (let i = 0; i < scene.etiquettes.length; i++)
      for (let j = i + 1; j < scene.etiquettes.length; j++) {
        const a = scene.etiquettes[i]!.boite,
          b = scene.etiquettes[j]!.boite;
        const separees = a.x + a.l <= b.x || b.x + b.l <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
        expect(separees).toBe(true);
      }
  });

  it('rendu « Verre » : « Situation », sans balayage, secteurs vides non nommés, polices du réglage', () => {
    const html = rendre(
      createElement(RadarTactique, { scene, total: reparties.length, onPoint: rien, onGroupe: rien }),
    );
    expect(html).toContain('<b>Situation</b>');
    expect(html).not.toContain('Situation tactique');
    expect(html).not.toContain('pc-balayage');
    const secteurs = [...html.matchAll(/class="pc-r-secteur"[^>]*>([^<]*)</g)].map((m) => m[1]);
    expect(secteurs).toHaveLength(3);
    const tailles = [...html.matchAll(/font-size="([\d.]+)"/g)].map((m) => Number(m[1]));
    expect(tailles.length).toBeGreaterThan(5);
    for (const taille of tailles) expect(taille * ECHELLE_1440).toBeGreaterThanOrEqual(13);
    // Zone cliquable de chaque point : 13,5 unités de rayon au moins.
    const zones = [...html.matchAll(/<circle [^>]*class="pc-zone"[^>]*>/g)].map((m) =>
      Number(/ r="([\d.]+)"/.exec(m[0])![1]),
    );
    expect(zones).toHaveLength(scene.points.length);
    for (const r of zones) expect(r).toBeGreaterThanOrEqual(REGLAGE_RADAR_LISIBLE.zone);
  });

  it('autres styles : dessin d’origine (balayage, « Situation tactique »)', () => {
    style.verre = false;
    const s = disposerRadar(reparties, casesDe(reparties));
    const html = rendre(
      createElement(RadarTactique, { scene: s, total: reparties.length, onPoint: rien, onGroupe: rien }),
    );
    expect(html).toContain('Situation tactique');
    expect(html).toContain('pc-balayage');
  });
});

describe('tuiles sobres (constat F19)', () => {
  const tuiles = {
    exploiteesPresentes: 0,
    aTraiter: { p1: 1, p2: 6 },
    aConfirmer: { failles: 4, produits: 2 },
    corrigeesCeMois: 12,
    enDepassement: 3,
    exploiteesSansCorrectif: 0,
    exploiteesCorrectifNonRenseigne: 0,
    finDeSupport: {
      constats: 4,
      machines: { lisibles: 3, horsLecture: true },
      services: { lisibles: 1, horsLecture: false },
    },
  };
  it('« Verre » : nombres sans zéro de tête, sans index de tuile', () => {
    const html = rendre(createElement(Tuiles, { tuiles }));
    expect(html).toContain('<b>6</b>');
    expect(html).not.toContain('<b>06</b>');
    expect(html).not.toMatch(/>0[1-6]</);
  });
  it('autres styles : deux chiffres et index, comme avant', () => {
    style.verre = false;
    const html = rendre(createElement(Tuiles, { tuiles }));
    expect(html).toContain('<b>06</b>');
    expect(html).toMatch(/>01</);
  });
});
