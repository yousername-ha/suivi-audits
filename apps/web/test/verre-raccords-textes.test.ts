/* Critique Impeccable de la refonte « Verre », fractures visibles (priorité P1 du RSSI, 08/12/2026), textes valables pour
   tous les styles.
   F1 : le rappel de l'en-tête du module et la description de l'onglet « Alertes » disent la règle de l'alerte critique
   (faille en P1 présente chez nous : exploitation avérée, ou montée en P1), comme la fenêtre d'alerte, la fiche et la vue
   d'ensemble ; « exploitée » reste réservé à l'exploitation avérée.
   F25 : plus de notes de chantier affichées (« à confirmer par le RSSI », « un retard est un attribut… ») dans les écrans
   et les articles d'aide concernés ; les commentaires du code ne comptent pas. Données entièrement fictives. */
import { MantineProvider } from '@mantine/core';
import { readFileSync } from 'node:fs';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { HELP_ARTICLES } from '../src/help';
import { RappelAlertesCritiquesVue } from '../src/vulnerabilites/Alertes';
import { texteAlertesCritiquesEnCours, texteBandeauAlerte } from '../src/vulnerabilites/vue-ensemble';

// Fournisseur réglé comme l'application sous la CSP (ADR 0006) : aucune balise <style> injectée.
const rendre = (n: ReactNode) =>
  renderToStaticMarkup(
    createElement(
      MemoryRouter,
      null,
      createElement(MantineProvider, { withCssVariables: false, withGlobalClasses: false }, n),
    ),
  );
const texte = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x27;|&#39;/g, '’')
    .replace(/\s+/g, ' ')
    .trim();
/** Source d'un fichier de l'interface, sans ses commentaires (blocs, lignes, et commentaires JSX). */
const source = (f: string) =>
  readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8')
    .replace(/\{\s*\/\*[\s\S]*?\*\/\s*\}/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')
    .replace(/\s+/g, ' ');

describe('F1 : rappel des alertes critiques, même règle que la fenêtre, la fiche et la vue d’ensemble', () => {
  it('une ou plusieurs alertes : « faille en P1 présente chez nous », jamais « faille exploitée »', () => {
    expect(texteAlertesCritiquesEnCours(1)).toBe('Une alerte critique en cours (faille en P1 présente chez nous)');
    expect(texteAlertesCritiquesEnCours(3)).toBe('3 alertes critiques en cours (failles en P1 présentes chez nous)');
    for (const n of [1, 2, 7]) {
      const t = texte(rendre(createElement(RappelAlertesCritiquesVue, { enCours: n })));
      expect(t).toContain(`${texteAlertesCritiquesEnCours(n)}.`);
      expect(t).not.toMatch(/exploitée/i);
      expect(t).toContain('Voir les alertes');
    }
  });

  it('le bandeau de la vue d’ensemble commence par la même phrase que le rappel', () => {
    for (const n of [1, 4]) {
      expect(texteBandeauAlerte(n, 0)).toBe(`${texteAlertesCritiquesEnCours(n)}.`);
      expect(texteBandeauAlerte(n, 2).startsWith(texteAlertesCritiquesEnCours(n))).toBe(true);
    }
  });

  it('description de l’onglet « Alertes » et article d’aide : critique quand une faille en P1 est présente', () => {
    const alertes = source('vulnerabilites/Alertes.tsx');
    expect(alertes).toContain('critique quand une faille en P1 est présente chez nous (exploitation avérée, ou montée');
    expect(alertes).not.toContain('faille exploitée est présente');
    expect(alertes).not.toContain('faille exploitée présente');
    const aide = HELP_ARTICLES.find((a) => a.id === 'vulnerabilites-alertes')!;
    const t = aide.steps.join(' ');
    expect(t).toContain('Une alerte critique s’ouvre quand une faille en P1 est présente chez nous');
    expect(t).not.toContain('quand une faille exploitée est présente');
  });
});

describe('F25 : aucune note de chantier affichée', () => {
  it('écrans du module Vulnérabilités : plus de « à confirmer par le RSSI »', () => {
    for (const f of [
      'vulnerabilites/Tendances.tsx',
      'vulnerabilites/Rapport.tsx',
      'vulnerabilites/SeuilsPriorite.tsx',
      'vulnerabilites/DelaisExceptions.tsx',
    ]) {
      const s = source(f);
      expect(s, f).not.toMatch(/confirmer par le RSSI/);
      expect(s, f).not.toMatch(/à confirmer par le\s*$/m);
    }
    // Les informations utiles restent, sans la note.
    expect(source('vulnerabilites/Tendances.tsx')).toContain('Instantanés gardés {v.retentionAns} ans.');
    expect(source('vulnerabilites/Rapport.tsx')).toContain('peut le produire, pour ce qu’elle lit.');
    expect(source('vulnerabilites/SeuilsPriorite.tsx')).toContain('Valeurs par défaut : {DEFAUTS}.');
    expect(source('vulnerabilites/DelaisExceptions.tsx')).toContain('échéance de douze mois au plus, et se décide');
  });

  it('articles d’aide des délais, du suivi, de la priorité, des tendances et du rapport : la note est retirée', () => {
    const article = (id: string) => HELP_ARTICLES.find((a) => a.id === id)!.steps.join(' ');
    for (const id of ['vulnerabilites-delais', 'vulnerabilites-suivi', 'vulnerabilites-priorite'])
      expect(article(id), id).not.toContain('à confirmer par le RSSI');
    expect(article('vulnerabilites-delais')).toContain('(par défaut : P1 48 heures');
    expect(article('vulnerabilites-priorite')).toContain('Valeurs par défaut : P1 48 heures');
    expect(article('vulnerabilites-suivi')).toContain('douze mois au plus.');
    const tendances = article('vulnerabilites-tendances');
    expect(tendances).toContain('Les instantanés sont gardés trois ans.');
    expect(tendances).toContain('Toute personne qui lit le module peut le produire, pour ce qu’elle lit.');
  });

  it('carte « Plan d’action (états) » de l’accueil : sous-titre utile, sans jargon de chantier', () => {
    const tdb = source('components/tdb-neon.tsx');
    expect(tdb).not.toContain('Un retard est un attribut');
    expect(tdb).not.toContain('statut supplémentaire');
    expect(tdb).toContain("'Plan d’action (états)', 'Les actions en retard sont comptées parmi les ouvertes',");
  });
});
