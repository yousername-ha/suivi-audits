/* Fiches longues en parties : intitulés jamais génériques ni répétés. Le découpage lui-même (colonnes, hauteur, pied de
   fenêtre) dépend de la mise en page du navigateur : il est vérifié par la recette de bout en bout (tests/e2e/specs/…-fiches-parties.spec.ts). */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  BASCULES_MAX,
  decoupageInstable,
  nommerParties,
  noterIssue,
  PREMIERE_PARTIE,
  SUIVI_INITIAL,
  titreCourt,
  type IssueFiche,
  type RepereDePartie,
} from '../src/components/fiches-parties';

const repere = (page: number, titre: string, options: Partial<RepereDePartie> = {}): RepereDePartie => ({
  page,
  titre,
  explicite: false,
  enTete: false,
  ...options,
});

describe('intitulés des parties d’une fiche', () => {
  it('retire la parenthèse d’explication et borne la longueur', () => {
    expect(titreCourt('Identification (processus inspiré de l’ISO/IEC 27005)')).toBe('Identification');
    expect(titreCourt('  Filiation   EBIOS RM (facultatif) ')).toBe('Filiation EBIOS RM');
    expect(titreCourt('Un intitulé de section fictif beaucoup trop long pour un onglet')).toHaveLength(30);
  });

  it('style « Verre » : intitulé entier, la coupe revenant au CSS seulement faute de place', () => {
    const long = 'Un intitulé de section fictif beaucoup trop long pour un onglet';
    expect(titreCourt(long, true)).toBe(long);
    expect(titreCourt('Procédures et ordre des opérations', true)).toBe('Procédures et ordre des opérations');
    // La parenthèse d'explication finale est toujours retirée.
    expect(titreCourt('Identification (processus inspiré de l’ISO/IEC 27005)', true)).toBe('Identification');
    // Sans l'option (styles « Sauge » et « Clair bleuté ») : coupe inchangée à 30 caractères.
    expect(titreCourt('Procédures et ordre des opérations')).toBe('Procédures et ordre des opéra…');
    // Les parties nommées par leur premier champ gardent le libellé entier, suivi des points de suspension de suite.
    expect(nommerParties(2, [], ['Type de plan', 'Procédures et ordre des opérations'], true)).toEqual([
      PREMIERE_PARTIE,
      'Procédures et ordre des opérations…',
    ]);
    expect(nommerParties(2, [], ['Type de plan', 'Procédures et ordre des opérations'])[1]).toBe(
      'Procédures et ordre des opéra…',
    );
  });

  it('nomme chaque partie par la section déclarée qui l’ouvre', () => {
    const reperes = [
      repere(1, 'Analyse', { explicite: true, enTete: true }),
      repere(1, 'Filiation EBIOS RM'),
      repere(2, 'Liens et preuves', { explicite: true, enTete: true }),
    ];
    expect(nommerParties(3, reperes)).toEqual([PREMIERE_PARTIE, 'Analyse', 'Liens et preuves']);
  });

  it('prolonge la section en cours au lieu d’un intitulé générique', () => {
    // La section « Analyse » occupe deux parties : la seconde n'a aucun titre en tête.
    const reperes = [repere(1, 'Analyse', { explicite: true, enTete: true }), repere(3, 'Liens', { explicite: true })];
    expect(nommerParties(4, reperes)).toEqual([PREMIERE_PARTIE, 'Analyse', 'Analyse (suite)', 'Liens']);
  });

  it('sans section déclarée, un titre en tête de partie la nomme ; un titre en milieu de partie non', () => {
    const reperes = [
      repere(0, 'Certificats'),
      repere(1, 'Contrôles à effectuer', { enTete: true }),
      repere(2, 'Historique'),
    ];
    // Partie 3 : elle commence par la fin des contrôles, le titre « Historique » n'arrive qu'ensuite.
    expect(nommerParties(3, reperes)).toEqual([
      PREMIERE_PARTIE,
      'Contrôles à effectuer',
      'Contrôles à effectuer (suite)',
    ]);
  });

  it('la première partie qui se prolonge donne « Informations (suite) », puis un rang', () => {
    expect(nommerParties(3, [])).toEqual([PREMIERE_PARTIE, 'Informations (suite)', 'Informations (suite 2)']);
  });

  it('une section ouverte au milieu d’une partie nomme la partie suivante, sans « (suite) »', () => {
    const reperes = [repere(0, 'Prochaines échéances'), repere(2, 'Fenêtre de réalisation', { enTete: true })];
    expect(nommerParties(3, reperes)).toEqual([PREMIERE_PARTIE, 'Prochaines échéances', 'Fenêtre de réalisation']);
  });

  it('un formulaire sans section nomme ses parties par leur premier champ', () => {
    expect(nommerParties(3, [], ['Intitulé', 'Date de la revue', 'Décisions'])).toEqual([
      PREMIERE_PARTIE,
      'Date de la revue…',
      'Décisions…',
    ]);
    // Un libellé déjà pris, absent ou trop long : jamais deux parties du même nom.
    const noms = nommerParties(4, [], ['A', 'Échéance', 'Échéance', undefined]);
    expect(noms).toEqual([PREMIERE_PARTIE, 'Échéance…', 'Informations (suite 2)', 'Informations (suite 3)']);
    expect(nommerParties(2, [], ['A', 'Un libellé de champ fictif beaucoup trop long pour un onglet'])[1]).toHaveLength(
      30,
    );
  });

  it('une section déclarée garde « (suite) » pour sa deuxième partie, puis le premier champ', () => {
    const reperes = [repere(1, 'Analyse', { explicite: true, enTete: true })];
    expect(nommerParties(4, reperes, ['Nom', 'Menace', 'Vraisemblance', 'Décision'])).toEqual([
      PREMIERE_PARTIE,
      'Analyse',
      'Analyse (suite)',
      'Décision…',
    ]);
  });

  it('deux sections de même nom restent distinctes', () => {
    const reperes = [repere(1, 'Contrôles', { enTete: true }), repere(2, 'Contrôles', { enTete: true })];
    const noms = nommerParties(3, reperes);
    expect(new Set(noms).size).toBe(3);
    expect(noms).toEqual([PREMIERE_PARTIE, 'Contrôles', 'Contrôles (suite)']);
  });

  it('aucun intitulé du type « Suite 2 » quel que soit le découpage', () => {
    for (let total = 2; total <= 6; total++) {
      for (const noms of [nommerParties(total, []), nommerParties(total, [repere(1, 'Analyse', { enTete: true })])]) {
        expect(noms).toHaveLength(total);
        expect(new Set(noms).size).toBe(total);
        expect(noms.some((n) => /^Suite\b/.test(n))).toBe(false);
      }
    }
  });
});

describe('feuille de style des fiches en parties', () => {
  const css = readFileSync(
    path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../packages/ui/src/neon-fiches-pages.css'),
    'utf8',
  );

  it('la hauteur vient de la mesure du contenu, la hauteur disponible n’étant que la valeur par défaut', () => {
    expect(css).toMatch(/\[data-fiche-paginee\] \{\s*block-size: var\(--fiche-hauteur, calc\(100dvh/);
  });

  it('une fenêtre de formulaire élargie passe sur une grille de douze colonnes, les champs courts sur leur place', () => {
    expect(css).toMatch(/\.fenetre-large\[data-fiche-etendue\] \{\s*--modal-size: 76rem;/);
    expect(css).toContain('grid-template-columns: repeat(12, minmax(0, 1fr));');
    expect(css).toMatch(/:is\(\.champ-format-code, \.champ-format-nombre\) \{\s*grid-column: span 2;/);
  });

  it('une pile imbriquée passe en flux bloc dans une fiche découpée, sauf alignement demandé', () => {
    expect(css).toMatch(
      /\.mantine-Stack-root\[style\*='--stack-align: stretch'\]:not\(\.fenetre-formulaire, \.fenetre-champs\) \{\s*display: block;/,
    );
  });

  it('une section déclarée ouvre une partie et les groupes de champs restent entiers', () => {
    expect(css).toMatch(/\[data-fiche-section\] \{\s*break-before: column;/);
    for (const groupeIndivisible of ['[data-fiche-entier]', '.mantine-InputWrapper-root', 'summary', 'tr,'])
      expect(css).toContain(groupeIndivisible);
  });
});

describe('va-et-vient entre découpage et défilement', () => {
  const suivre = (issues: IssueFiche[]) => issues.reduce(noterIssue, SUIVI_INITIAL);

  it('une issue stable, ou un seul changement (contenu chargé, police appliquée), garde le découpage possible', () => {
    expect(decoupageInstable(suivre(['decoupee', 'decoupee', 'decoupee']))).toBe(false);
    expect(decoupageInstable(suivre(['defilement', 'defilement', 'decoupee', 'decoupee']))).toBe(false);
  });

  it('découpée, puis au défilement, puis de nouveau découpée : instable, la fiche garde son défilement', () => {
    // Suite relevée sur la fenêtre « Sauvegardes et restauration » (trace CI du 25/11/2026), où chaque issue relançait
    // l'autre par l'observateur de taille tant que la fenêtre restait ouverte.
    const suivi = suivre(['defilement', 'defilement', 'decoupee', 'defilement']);
    expect(suivi.bascules).toBe(BASCULES_MAX);
    expect(decoupageInstable(suivi)).toBe(true);
    // Le repli « instable » est lui-même un défilement : l'état ne bouge plus.
    expect(decoupageInstable(noterIssue(suivi, 'defilement'))).toBe(true);
  });

  it('un changement du contenu, de l’écran ou des préférences repart du suivi initial', () => {
    expect(decoupageInstable(noterIssue(SUIVI_INITIAL, 'decoupee'))).toBe(false);
    expect(SUIVI_INITIAL).toEqual({ derniere: null, bascules: 0 });
  });
});
