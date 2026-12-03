/* Scénarios EBIOS RM, lot 2 (ADR 0118) : saisie dans les fiches. Mode opératoire structuré d'un scénario opérationnel
   (étapes et mesures, regroupées), état, échéance et porteur typé d'une mesure, dates d'une étude ; affichage sobre des
   étapes dans l'atelier 4 et en-tête de l'étude. Rendu statique, sans réseau ni base. Données fictives. */
import { readFileSync } from 'node:fs';
import { MantineProvider } from '@mantine/core';
import type { GrcKind } from '@suivi/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DatesEtude, EtapesScenario } from '../src/grc/Ebios';
import { Fields } from '../src/pilotage/Fields';

const rendu = (element: ReactElement) =>
  renderToStaticMarkup(
    createElement(MantineProvider, null, createElement(QueryClientProvider, { client: new QueryClient() }, element)),
  );
const SMSI = '11111111-1111-4111-8111-111111111111';
const M = (n: number) => `object:${n}0000000-0000-4000-8000-000000000000`;
const champs = (kind: GrcKind, data: Record<string, unknown>, readonly = false) =>
  rendu(createElement(Fields, { kind, data, onChange: () => {}, sources: [], readonly, smsi: SMSI }));
/** Texte d'un fragment rendu : on garde ce qui est hors des balises (lecture seule de l'HTML produit par le test). */
const texte = (fragment: string) =>
  fragment
    .split('<')
    .map((morceau, i) => (i === 0 ? morceau : morceau.slice(morceau.indexOf('>') + 1)))
    .join('');
/** Libellés des champs rendus, dans l'ordre. */
const libelles = (html: string) =>
  [...html.matchAll(/<label[^>]*>([\s\S]*?)<\/label>/g)].map((m) => texte(m[1]!).trim());

describe('fiche d’un scénario opérationnel : mode opératoire structuré', () => {
  const html = champs('operational_scenario', {
    attackSequence: 'Texte libre conservé',
    knowStep: 'Recherche en sources ouvertes',
    knowMeasureRefs: [M(1)],
    protectionMeasureRefs: [M(2)],
  });

  it('regroupe les étapes et leurs mesures sous « Mode opératoire structuré », après la séquence d’attaque', () => {
    expect(html).toMatch(/<fieldset[^>]*class="[^"]*champs-groupe/);
    expect(html).toContain('Mode opératoire structuré</legend>');
    const l = libelles(html);
    const debut = l.indexOf('Mode opératoire (séquence d’attaque)');
    expect(debut).toBeGreaterThanOrEqual(0);
    expect(l.slice(debut, debut + 11)).toEqual([
      'Mode opératoire (séquence d’attaque)',
      '1 · Connaître',
      'Mesures qui coupent l’étape « Connaître »',
      '2 · Rentrer',
      'Mesures qui coupent l’étape « Rentrer »',
      '3 · Trouver',
      'Mesures qui coupent l’étape « Trouver »',
      '4 · Exploiter',
      'Mesures qui coupent l’étape « Exploiter »',
      'Mesures de protection (après l’événement)',
      'Vraisemblance',
    ]);
    // Le groupe contient exactement les neuf champs du mode opératoire structuré.
    const groupe = /<fieldset[\s\S]*?<\/fieldset>/.exec(html)![0];
    expect(libelles(groupe)).toHaveLength(9);
  });

  it('une étape est un champ d’une ligne, avec son aide ; le texte libre reste une zone de texte', () => {
    expect(html).toMatch(/<input[^>]*value="Recherche en sources ouvertes"/);
    expect(html).toContain('Ce que l’attaquant apprend de la cible avant d’agir.');
    expect(html).toMatch(/<textarea[^>]*>Texte libre conservé<\/textarea>/);
  });

  it('en lecture seule, les champs du groupe sont désactivés', () => {
    const lecture = champs('operational_scenario', { knowStep: 'Étape' }, true);
    const groupe = /<fieldset[\s\S]*?<\/fieldset>/.exec(lecture)![0];
    expect(groupe).toMatch(/<input[^>]*disabled[^>]*value="Étape"|<input[^>]*value="Étape"[^>]*disabled/);
  });
});

describe('fiche d’une mesure : état, échéance et porteur typé', () => {
  const html = champs('measure', { implementationState: 'in_progress', dueAt: '2027-03-31', ownerId: null });

  it('rend « État », « Échéance » et « Porteur » avec l’aide sur l’absence d’accès', () => {
    const l = libelles(html);
    expect(l).toEqual(expect.arrayContaining(['État', 'Échéance', 'Porteur']));
    expect(html).toMatch(/<input[^>]*type="date"[^>]*value="2027-03-31"|<input[^>]*value="2027-03-31"[^>]*type="date"/);
    expect(html).toContain('value="En cours"');
    expect(html).toContain('la désignation n’ouvre l’accès à la mesure à personne');
  });
});

describe('fiche d’une étude : dates', () => {
  it('rend « Évaluée le » et « Prochaine revue »', () => {
    const l = libelles(champs('risk_study', { assessedAt: '2026-12-03', reviewAt: '2027-12-03' }));
    expect(l).toEqual(expect.arrayContaining(['Évaluée le', 'Prochaine revue']));
  });
});

describe('atelier 4 et en-tête de l’étude', () => {
  it('affiche sobrement les étapes saisies et le nombre de mesures par étape', () => {
    const html = rendu(
      createElement(EtapesScenario, {
        data: {
          knowStep: 'Recherche en sources ouvertes',
          exploitStep: 'Chiffrement des serveurs',
          exploitMeasureRefs: [M(1), M(2)],
          enterMeasureRefs: [],
          protectionMeasureRefs: [M(3)],
        },
      }),
    );
    expect(html).toContain('aria-label="Mode opératoire structuré"');
    const items = [...html.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map((m) => texte(m[1]!));
    expect(items).toEqual([
      '1 · Connaître Recherche en sources ouvertes (aucune mesure)',
      '4 · Exploiter Chiffrement des serveurs (2 mesures)',
      'Protection (1 mesure)',
    ]);
  });

  it('n’affiche rien tant qu’aucune étape n’est saisie', () => {
    expect(renderToStaticMarkup(createElement(EtapesScenario, { data: { attackSequence: 'Texte libre' } }))).toBe('');
  });

  it('en-tête : « Évaluée le » et « Prochaine revue », ou leur absence', () => {
    expect(rendu(createElement(DatesEtude, { data: { assessedAt: '2026-12-03', reviewAt: '2027-12-03' } }))).toContain(
      'Évaluée le 03/12/2026 · Prochaine revue le 03/12/2027',
    );
    expect(rendu(createElement(DatesEtude, { data: {} }))).toContain(
      'Évaluation non datée · Prochaine revue non planifiée',
    );
  });

  it('lisibilité : classes de la charte, sans graisse ni taille codées dans le composant', () => {
    const source = readFileSync(new URL('../src/grc/Ebios.tsx', import.meta.url), 'utf8');
    const bloc = source.slice(source.indexOf('export function EtapesScenario'), source.indexOf('const ETAT_SOCLE'));
    expect(bloc).not.toMatch(/\bfw=|\bfz=|size="xs"/);
    const css = readFileSync(new URL('../../../packages/ui/src/neon-fiches-sobres.css', import.meta.url), 'utf8');
    for (const classe of ['.texte-etapes', '.texte-etape-phase', '.texte-etude-dates', '.champs-groupe'])
      expect(css).toContain(classe);
    const regles = css.slice(css.indexOf('/* Scénarios EBIOS RM (ADR 0118)'));
    expect(regles).not.toMatch(/\d(px|rem)\b/);
    for (const m of regles.matchAll(/font-weight:\s*(\d+)/g)) expect(Number(m[1])).toBeGreaterThanOrEqual(500);
    for (const m of regles.matchAll(/font-size:\s*([^;]+);/g))
      expect(m[1]).toMatch(/var\(--mantine-font-size-(sm|md)\)/);
  });
});
