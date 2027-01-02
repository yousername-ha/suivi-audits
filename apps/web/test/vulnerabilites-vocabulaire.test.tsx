/* Refonte visuelle du module Vulnérabilités (demande du RSSI du 15/12/2026) : petit vocabulaire commun (mini-barre, barre
   segmentée, puce d'évolution, carte « inventaire ») et onglets à deux niveaux (groupe, puis page). Les dessins sont
   décoratifs et sans style en ligne (ADR 0006) ; le nombre et le sens restent écrits ; aucune adresse n'est perdue.
   Données fictives, rendu statique sans réseau ni base. */
import { MantineProvider } from '@mantine/core';
import type { Action, Module } from '@suivi/shared';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OngletsRubriques, rubriquesParGroupe } from '../src/components/OngletsRubriques';
import { localiser, rubriquesVisibles } from '../src/navigation';
import {
  BarreSegmentee,
  CarteInventaire,
  Evolution,
  MiniBarre,
  part,
  TEINTE_VX_PRIORITE,
  teinteEpss,
} from '../src/vulnerabilites/Vocabulaire';

const { permissions } = vi.hoisted(() => ({ permissions: new Set<string>() }));
vi.mock('../src/session', () => ({
  useCan: () => (m: Module, a: Action) => permissions.has(`${m}:${a}`),
}));
beforeEach(() => permissions.clear());

const rendre = (n: ReactNode) =>
  renderToStaticMarkup(createElement(MantineProvider, { withCssVariables: false, withGlobalClasses: false }, n));
const navigation = (pathname: string) =>
  renderToStaticMarkup(
    createElement(
      MantineProvider,
      null,
      createElement(MemoryRouter, { initialEntries: [pathname] }, createElement(OngletsRubriques)),
    ),
  );
const traits = (html: string) =>
  [...html.matchAll(/<line\b[^>]*x1="([\d.]+)"[^>]*x2="([\d.]+)"[^>]*class="([^"]+)"/g)].map((m) => ({
    longueur: Number(m[2]) - Number(m[1]),
    classe: m[3]!,
  }));

describe('vocabulaire du module : règles de teinte', () => {
  it('la priorité garde une teinte distincte par niveau, P1 en rose', () => {
    expect(TEINTE_VX_PRIORITE).toEqual({ P1: 'rose', P2: 'jaune', P3: 'bleu', P4: 'gris' });
    expect(new Set(Object.values(TEINTE_VX_PRIORITE)).size).toBe(4);
  });
  it('le score EPSS : 0,5 et plus en rose, 0,1 et plus en jaune, sinon bleu', () => {
    expect([teinteEpss(0.94), teinteEpss(0.5), teinteEpss(0.34), teinteEpss(0.1), teinteEpss(0.02)]).toEqual([
      'rose',
      'rose',
      'jaune',
      'jaune',
      'bleu',
    ]);
  });
  it('la part est bornée à [0, 1] et vaut 0 sans maximum', () => {
    expect(part(3, 4)).toBe(0.75);
    expect(part(9, 4)).toBe(1);
    expect(part(2, 0)).toBe(0);
    expect(part(-1, 4)).toBe(0);
  });
});

describe('vocabulaire du module : dessins décoratifs, nombres écrits', () => {
  it('la mini-barre écrit le nombre et dessine un trait proportionnel caché aux lecteurs d’écran', () => {
    const moitie = rendre(<MiniBarre valeur={5} max={10} teinte="rose" />);
    expect(moitie).toContain('class="vx-nombre vx-teinte--rose"');
    expect(moitie).toContain('<span class="vx-nombre__valeur">5</span>');
    expect(moitie).toMatch(/<svg[^>]*aria-hidden="true"/);
    expect(moitie).not.toMatch(/\sstyle=/);
    const pleine = rendre(<MiniBarre valeur={10} max={10} teinte="rose" />);
    expect(traits(moitie)[0]!.longueur).toBeCloseTo(traits(pleine)[0]!.longueur / 2, 5);
    const score = rendre(
      <MiniBarre valeur={0.34} max={1} teinte="jaune">
        0,34
      </MiniBarre>,
    );
    expect(score).toContain('<span class="vx-nombre__valeur">0,34</span>');
  });
  it('une mini-barre à zéro ne dessine aucun trait, une petite valeur reste visible', () => {
    expect(traits(rendre(<MiniBarre valeur={0} max={10} teinte="cyan" />))).toEqual([]);
    expect(traits(rendre(<MiniBarre valeur={1} max={1000} teinte="cyan" />))[0]!.longueur).toBeGreaterThan(1);
  });
  it('la barre segmentée dessine un segment par part non nulle, dans l’ordre, sous le total de référence', () => {
    const html = rendre(
      <BarreSegmentee
        total={20}
        segments={[
          { cle: 'P1', valeur: 2, teinte: 'rose' },
          { cle: 'P2', valeur: 0, teinte: 'jaune' },
          { cle: 'P3', valeur: 8, teinte: 'bleu' },
        ]}
      />,
    );
    expect(html).toMatch(/<svg[^>]*class="vx-segments"[^>]*aria-hidden="true"/);
    expect(html).not.toMatch(/\sstyle=/);
    const t = traits(html);
    expect(t.map((x) => x.classe)).toEqual([
      'vx-segments__fond',
      'vx-segments__part vx-teinte--rose',
      'vx-segments__part vx-teinte--bleu',
    ]);
    expect(t[2]!.longueur).toBeCloseTo(t[1]!.longueur * 4, 5);
    // Dix sur vingt : les parts ne couvrent qu'environ la moitié de la ligne de fond.
    expect(t[1]!.longueur + t[2]!.longueur).toBeLessThan(t[0]!.longueur * 0.55);
  });
  it('la puce d’évolution montre la flèche et dit le sens en toutes lettres', () => {
    const hausse = rendre(<Evolution ecart={2} />);
    expect(hausse).toContain('vx-evolution--hausse');
    expect(hausse).toMatch(/<span aria-hidden="true">↑ 2<\/span>/);
    expect(hausse).toContain('en hausse de 2 sur 7 jours');
    expect(rendre(<Evolution ecart={-3} />)).toContain('en baisse de 3 sur 7 jours');
    const stable = rendre(<Evolution ecart={0} />);
    expect(stable).toContain('vx-evolution--stable');
    expect(stable).toContain('inchangé sur 7 jours');
  });
  it('la carte « inventaire » : surtitre, titre gras, mesures en liste de définitions, bande d’alerte, progression', () => {
    const html = rendre(
      <CarteInventaire
        icone={<svg />}
        surtitre="Groupe de machines"
        titre="Serveurs de démonstration"
        etat="attention"
        mesures={[{ cle: 'm', valeur: 12, libelle: 'machines' }]}
        alerte="2 machines en fin de support"
        progression={{ libelle: 'Couverture', valeur: 3, max: 4 }}
      />,
    );
    expect(html).toContain('data-etat="attention"');
    expect(html).toContain('<span class="vx-carte__icone" aria-hidden="true">');
    expect(html).toContain('<span class="vx-carte__surtitre">Groupe de machines</span>');
    expect(html).toContain('<strong class="vx-carte__titre">Serveurs de démonstration</strong>');
    expect(html).toContain('<dt>machines</dt><dd>12</dd>');
    expect(html).toContain('<p class="vx-carte__alerte">2 machines en fin de support</p>');
    expect(html).toContain('vx-carte__progression vx-teinte--cyan');
    expect(html).not.toMatch(/\sstyle=/);
    expect(rendre(<CarteInventaire titre="Sans alerte" />)).not.toContain('vx-carte__alerte');
  });
});

describe('onglets du module à deux niveaux : groupe, puis page', () => {
  it('chaque groupe est un bouton qui commande sa liste ; seule la liste de la page courante est affichée', () => {
    permissions.add('vulnerabilites:lire');
    const html = navigation('/vulnerabilites/machines');
    expect(html).toContain('aria-label="Rubriques : Vulnérabilités"');
    expect(html).toContain('onglets-rubriques--niveaux');
    const boutons = [...html.matchAll(/<button\b([^>]*)>([^<]*)<\/button>/g)];
    expect(boutons.map((b) => b[2])).toEqual(['Suivi', 'Veille et détection', 'Réglages']);
    for (const [, attributs] of boutons) {
      expect(attributs).toContain('type="button"');
      expect(attributs).toMatch(/aria-controls="[^"]+"/);
    }
    const ouvert = boutons.filter((b) => b[1]!.includes('aria-expanded="true"'));
    expect(ouvert.map((b) => b[2])).toEqual(['Veille et détection']);
    expect(ouvert[0]![1]).toContain('data-courant="true"');
    // Les listes fermées restent dans la page (hidden) : aucune adresse perdue, même ordre qu'avant.
    const groupes = [...html.matchAll(/<div\b([^>]*role="group"[^>]*)>/g)].map((g) => g[1]!);
    expect(groupes).toHaveLength(3);
    expect(groupes.filter((g) => !/\shidden=""/.test(g))).toHaveLength(1);
    for (const g of groupes) {
      const id = g.match(/id="([^"]+)"/)?.[1];
      expect(boutons.some((b) => b[1]!.includes(`aria-controls="${id}"`))).toBe(true);
    }
    const lieu = localiser('/vulnerabilites/machines')!;
    const attendu = rubriquesVisibles(lieu.destination, (m, a) => permissions.has(`${m}:${a}`));
    const hrefs = [...html.matchAll(/<a\b[^>]*href="([^"]+)"/g)].map((m) => m[1]);
    expect(hrefs).toEqual(rubriquesParGroupe(attendu).flatMap((b) => b.rubriques.map((r) => r.to)));
  });

  it('les autres modules gardent leur navigation (aucun bouton de groupe hors Vulnérabilités)', () => {
    permissions.add('pilotage:lire');
    const html = navigation('/pilotage/indicateurs');
    expect(html).not.toContain('onglets-rubriques--niveaux');
    expect(html).not.toContain('onglets-niveaux__groupe');
  });
});

describe('feuille du module à sa place, sans couleur en dur dans le vocabulaire', () => {
  const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src');
  it('main.tsx charge verre-vulnerabilites.css une fois, après les feuilles « Verre » de fond et avant le mode clair', () => {
    const main = readFileSync(path.join(SRC, 'main.tsx'), 'utf8');
    const imports = [...main.matchAll(/^import '(@suivi\/ui\/[^']+\.css)';/gm)].map((m) => m[1]);
    const rang = imports.indexOf('@suivi/ui/verre-vulnerabilites.css');
    expect(imports.filter((f) => f === '@suivi/ui/verre-vulnerabilites.css')).toHaveLength(1);
    // Page Tâches récurrentes (15/12/2026) : sa feuille, au même vocabulaire, suit celle du module, toujours avant le mode
    // clair.
    // Registre en fenêtre (16/12/2026) : sa feuille suit celle de la page Tâches récurrentes.
    expect(imports.slice(rang - 1, rang + 9)).toEqual([
      '@suivi/ui/verre-sobre.css',
      '@suivi/ui/verre-vulnerabilites.css',
      '@suivi/ui/verre-recurrences.css',
      '@suivi/ui/verre-registre.css',
      '@suivi/ui/verre-metriques.css',
      '@suivi/ui/verre-travail.css',
      '@suivi/ui/verre-conformite.css',
      '@suivi/ui/verre-mesure.css',
      '@suivi/ui/verre-trajectoire.css',
      '@suivi/ui/verre-clair.css',
    ]);
    expect(imports.at(-1)).toBe('@suivi/ui/verre-typo.css');
  });
  it('Vocabulaire.tsx ne contient ni couleur ni longueur CSS', () => {
    const code = readFileSync(path.join(SRC, 'vulnerabilites/Vocabulaire.tsx'), 'utf8');
    expect(code).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|\d(px|rem)\b|style=\{/i);
  });
});
