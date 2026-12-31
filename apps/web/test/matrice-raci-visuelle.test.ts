/* Matrice RACI visuelle de « Qui décide quoi » (style Verre) : cycle des lettres d'une case, charge par rôle et rendu
   (pastilles nommées, contrôle de la ligne, lecture seule sans bouton). Données fictives. */
import { MantineProvider } from '@mantine/core';
import { RACI_DECISIONS_LETTRES_LIBELLES } from '@suivi/shared';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { compteLettres, lettreSuivante, MatriceRaciVisuelle } from '../src/pilotage/MatriceRaciVisuelle';
import { MOTS_DECISIONS } from '../src/pilotage/QuiDecideQuoi';
import type { ContenuRaci } from '../src/pilotage/raci';

const contenu: ContenuRaci = {
  activites: [
    { id: 'd1', libelle: 'Décision fictive 1' },
    { id: 'd2', libelle: 'Décision fictive 2' },
  ],
  acteurs: [
    { id: 'r1', libelle: 'Rôle fictif 1' },
    { id: 'r2', libelle: 'Rôle fictif 2' },
  ],
  cases: [
    { activite: 'd1', acteur: 'r1', lettre: 'A' },
    { activite: 'd1', acteur: 'r2', lettre: 'R' },
    { activite: 'd2', acteur: 'r2', lettre: 'R' },
    { activite: 'retiree', acteur: 'r2', lettre: 'R' },
  ],
};
const rendu = (modifiable: boolean) =>
  renderToStaticMarkup(
    createElement(
      MantineProvider,
      null,
      createElement(MatriceRaciVisuelle, {
        label: 'Matrice fictive',
        contenu,
        colonnes: contenu.acteurs.map((a) => ({ ...a, renommable: false, retirable: false })),
        controles: [
          { activite: 'd1', libelle: 'Décision fictive 1', a: 1, r: 1, ecarts: [] },
          { activite: 'd2', libelle: 'Décision fictive 2', a: 0, r: 1, ecarts: ['aucun_a'] },
        ],
        modifiable,
        onChange: () => undefined,
        mots: MOTS_DECISIONS,
        libelles: RACI_DECISIONS_LETTRES_LIBELLES,
      }),
    ),
  );

describe('Matrice RACI visuelle', () => {
  it('fait tourner une case : — → R → A → C → I → —', () => {
    expect(lettreSuivante(null)).toBe('R');
    expect(lettreSuivante('R')).toBe('A');
    expect(lettreSuivante('A')).toBe('C');
    expect(lettreSuivante('C')).toBe('I');
    expect(lettreSuivante('I')).toBeNull();
  });
  it('compte la charge d’un rôle sans les cases d’une décision absente', () => {
    expect(compteLettres(contenu, 'r2', 'R')).toBe(2);
    expect(compteLettres(contenu, 'r1', 'A')).toBe(1);
    expect(compteLettres(contenu, 'r1', 'R')).toBe(0);
  });
  it('présente chaque case en pastille nommée et le contrôle de la ligne', () => {
    const html = rendu(true);
    expect(html).toContain('aria-label="Décision fictive 1 – Rôle fictif 1 : A, approuve. Changer pour C, consulté"');
    expect(html).toContain('aria-label="Décision fictive 2 – Rôle fictif 1 : non concerné. Changer pour R, réalise"');
    expect(html).toMatch(/data-controle="a-revoir"/);
    expect(html).toContain('2 R');
    expect(html).not.toContain('<select');
  });
  it('n’offre aucun bouton en lecture seule', () => {
    expect(rendu(false)).not.toContain('<button');
  });
});
