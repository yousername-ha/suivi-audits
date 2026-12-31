/* Écran mural et style « Verre » (critique de la refonte Verre, constat F72) : le mur n'est pas dans la coquille ; il reçoit le
   style posé sur <html> par index.html dès le premier rendu, comme toutes les pages (style unique, ADR 0121). */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const lire = (chemin: string) => readFileSync(new URL(chemin, import.meta.url), 'utf8');

describe('écran mural : style « Verre »', () => {
  it('servi par la même page index.html que le reste, qui pose le style', () => {
    expect(lire('../index.html')).toContain('<html lang="fr" data-style="verre"');
    expect(lire('../src/main.tsx')).toMatch(/path: '\/mur', element: <MurPage \/>/);
  });
  it('aucun écran ne retire ni ne remplace ce style', () => {
    expect(lire('../src/pages/Mur.tsx')).not.toMatch(/dataset\.style|removeAttribute\('data-style'\)/);
  });
});
