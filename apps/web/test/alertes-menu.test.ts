/* Pastilles du menu : rouge réservé aux alertes critiques du module Vulnérabilités, neutre (gris) pour tout autre compteur
   (décision du RSSI du 10/12/2026, « Rouge = critique seul »), absente sans alerte. */
import { MantineProvider } from '@mantine/core';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  alerteDeFamille,
  alertesDepuisSynthese,
  alertesDuMenu,
  alerteVulnerabilites,
  LibelleAlerte,
} from '../src/pilotage/alertes-menu';
import type { SyntheseApi } from '../src/components/Synthese';

const ICI = path.dirname(fileURLToPath(import.meta.url));

const base = {
  ecarts: { total: 5, ouverts: 3, enRetard: 2, aEcheance: 0, parStatut: {}, parType: {} },
  indicateurs: { total: 6, atteints: 3, nonAtteints: 1, nonMesures: 2 },
  pilotage: { constatsOuverts: 1, risques: 4, risquesSansDecision: 2, actionsEnRetard: 3 },
} as unknown as SyntheseApi;

describe('alertes du menu', () => {
  // Décision du RSSI du 10/12/2026 (« Rouge = critique seul ») : indicateurs non atteints et échéances dépassées passent en
  // neutre (auparavant : rouge: true).
  it('compte en neutre les indicateurs non atteints, les échéances dépassées et les risques sans décision', () => {
    const a = alertesDepuisSynthese(base);
    expect(a['objectifs']).toMatchObject({ n: 1, rouge: false });
    expect(a['plan-actions']).toMatchObject({ n: 5, rouge: false });
    expect(a['risques']).toMatchObject({ n: 2, rouge: false });
    expect(a['referentiels']).toBeUndefined();
  });
  // Décision du RSSI du 10/12/2026 : la famille n'est rouge que par une alerte critique (auparavant : rouge par les
  // indicateurs non atteints et les échéances dépassées de ses destinations).
  it('totalise une famille et reste rouge dès qu’une destination est rouge (alerte critique seulement)', () => {
    const a = alertesDepuisSynthese(base);
    expect(alerteDeFamille(a, [{ id: 'objectifs' }, { id: 'plan-actions' }, { id: 'revues' }])).toMatchObject({
      n: 6,
      rouge: false,
    });
    const avecCritiques = alertesDuMenu(base, { alertesCritiques: 2 });
    // Famille rouge : son nombre ne compte que les alertes critiques, jamais les 2 risques sans décision (décision du RSSI
    // du 10/12/2026, « Rouge = critique seul »).
    expect(alerteDeFamille(avecCritiques, [{ id: 'risques' }, { id: 'vulnerabilites' }])).toMatchObject({
      n: 2,
      rouge: true,
      detail: '2 alertes critiques',
    });
    expect(alerteDeFamille(a, [{ id: 'revues' }])).toBeUndefined();
  });
  it('dit ce que compte la pastille des échéances dépassées : actions et constats (constat F23)', () => {
    expect(alertesDepuisSynthese(base)['plan-actions']?.detail).toBe('5 échéances dépassées : 3 actions, 2 constats');
    const seul = { ...base, ecarts: { ...base.ecarts!, enRetard: 0 } } as SyntheseApi;
    expect(alertesDepuisSynthese(seul)['plan-actions']).toMatchObject({
      n: 3,
      detail: '3 échéances dépassées : 3 actions',
    });
  });
  it('style Verre : chaque destination compte ses propres retards, la famille les additionne (constat F23)', () => {
    const a = alertesDepuisSynthese(base, { separerRetards: true });
    // Plan d'actions : le nombre de sa tuile « En retard » (actions seulement). Neutre depuis la décision du RSSI du
    // 10/12/2026 (auparavant : rouge: true).
    expect(a['plan-actions']).toEqual({ n: 3, rouge: false, detail: '3 actions en retard (échéance dépassée)' });
    expect(a['amelioration']).toEqual({ n: 2, rouge: false, detail: '2 constats en retard (échéance dépassée)' });
    expect(a['risques']).toMatchObject({ n: 2, rouge: false });
    expect(
      alerteDeFamille(a, [{ id: 'amelioration' }, { id: 'plan-actions' }, { id: 'recurrences' }, { id: 'registres' }]),
    ).toEqual({
      n: 5,
      rouge: false, // décision du RSSI du 10/12/2026 (auparavant : true)
      detail: '2 constats en retard (échéance dépassée), 3 actions en retard (échéance dépassée)',
    });
    const sansConstat = { ...base, ecarts: { ...base.ecarts!, enRetard: 0 } } as SyntheseApi;
    expect(alertesDepuisSynthese(sansConstat, { separerRetards: true })['amelioration']).toBeUndefined();
  });
  it('n’affiche aucune pastille sans donnée ni droit de lecture', () => {
    expect(alertesDepuisSynthese(undefined)).toEqual({});
    const sain = {
      ...base,
      ecarts: { ...base.ecarts, enRetard: 0 },
      indicateurs: { ...base.indicateurs!, nonAtteints: 0 },
      pilotage: { ...base.pilotage!, risquesSansDecision: 0, actionsEnRetard: 0 },
    } as SyntheseApi;
    expect(alertesDepuisSynthese(sain)).toEqual({});
  });
});

describe('pastille rouge des alertes critiques (décision du RSSI du 10/12/2026, « Rouge = critique seul »)', () => {
  it('pastille rouge sur l’entrée Vulnérabilités tant qu’une alerte critique est ouverte, rien sinon', () => {
    expect(alerteVulnerabilites(2)).toEqual({ n: 2, rouge: true, detail: '2 alertes critiques' });
    expect(alerteVulnerabilites(1)).toEqual({ n: 1, rouge: true, detail: '1 alerte critique' });
    expect(alerteVulnerabilites(0)).toBeUndefined();
    expect(alerteVulnerabilites(undefined)).toBeUndefined();
    expect(alertesDuMenu(undefined, { alertesCritiques: 3 })).toEqual({
      vulnerabilites: { n: 3, rouge: true, detail: '3 alertes critiques' },
    });
    expect(alertesDuMenu(undefined, { alertesCritiques: 0 })).toEqual({});
    // Sans droit de lire le module (alertesCritiques non fourni) : aucune pastille.
    expect(alertesDuMenu(undefined)).toEqual({});
  });

  it('aucun autre compteur du menu n’est rouge, avec ou sans alerte critique, dans les deux présentations', () => {
    for (const separerRetards of [false, true])
      for (const alertesCritiques of [0, 2]) {
        const a = alertesDuMenu(base, { separerRetards, alertesCritiques });
        const rouges = Object.entries(a)
          .filter(([, x]) => x?.rouge)
          .map(([id]) => id);
        expect(rouges).toEqual(alertesCritiques ? ['vulnerabilites'] : []);
        expect(Object.keys(a).length).toBeGreaterThan(rouges.length);
      }
  });

  it('nom accessible sans nom de machine ni de périmètre ; rouge et neutre marqués pour la feuille de style', () => {
    const rendre = (alerte: Parameters<typeof LibelleAlerte>[0]['alerte']) =>
      renderToStaticMarkup(
        createElement(
          MantineProvider,
          { withCssVariables: false, withGlobalClasses: false },
          createElement(LibelleAlerte, { libelle: 'Vulnérabilités', alerte }),
        ),
      );
    const rouge = rendre(alerteVulnerabilites(2));
    expect(rouge).toMatch(
      /class="[^"]*nav-pastille[^"]*"[^>]*data-alerte="rouge"[^>]*aria-label="2 alertes critiques"/,
    );
    const neutre = rendre(alertesDepuisSynthese(base)['risques']);
    expect(neutre).toMatch(/data-alerte="neutre"/);
    expect(neutre).not.toMatch(/data-alerte="rouge"/);
    expect(neutre).not.toMatch(/data-variant="filled"/);
  });

  it('feuilles de style : rouge réservé à data-alerte="rouge", pastille neutre grise, dans tous les styles', () => {
    const lire = (f: string) =>
      readFileSync(path.resolve(ICI, '../../../packages/ui/src', f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const regles = (css: string) =>
      [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ prelude: m[1]!.trim(), corps: m[2]! }));
    let rouges = 0;
    for (const f of ['styles.css', 'verre-typo.css', 'verre.css', 'neon-menu.css', 'verre-sobre.css']) {
      for (const r of regles(lire(f)).filter((x) => x.prelude.includes('nav-pastille'))) {
        const rougeDeclare = /#c92a2a|#ef4444|--mantine-color-red|rgba\(239, 68, 68/i.test(r.corps);
        // Tout rouge déclaré pour une pastille l'est sous [data-alerte='rouge'].
        if (rougeDeclare) {
          rouges++;
          expect(r.prelude, `${f} : ${r.prelude}`).toContain("[data-alerte='rouge']");
        }
      }
    }
    // Pastille rouge du style par défaut (styles.css) et du style « Verre » (verre-typo.css) ; les deux points rouges du
    // rail sont partis avec l'essai du menu épuré (décision du RSSI du 31/12/2026).
    expect(rouges).toBe(2);
    const styles = lire('styles.css');
    expect(styles).toMatch(
      /\.nav-pastille\[data-alerte='neutre'\][^{]*\{[^}]*background: var\(--nav-pastille-neutre-fond\);/,
    );
    expect(styles).toMatch(/:root \{\s*--nav-pastille-neutre-fond: var\(--mantine-color-gray-3\);/);
    expect(styles).toMatch(
      /\[data-mantine-color-scheme='dark'\] \{\s*--nav-pastille-neutre-fond: var\(--mantine-color-gray-7\);/,
    );
  });
});
