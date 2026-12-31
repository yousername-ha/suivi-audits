/* Préférences d'affichage retirées avec les anciens affichages (style « Verre » unique, ADR 0121) : présentation de l'accueil,
   forme des onglets et boîte d'outils claire ou bleu nuit. Une valeur déjà enregistrée est ignorée, sans erreur. */
import { describe, expect, it } from 'vitest';
import { DEFAULT_PREFERENCES, Preferences } from '../src/affichage.js';

describe('préférences d’affichage retirées', () => {
  it('absentes des valeurs par défaut', () => {
    for (const cle of ['accueil', 'onglets', 'boiteOutils']) expect(DEFAULT_PREFERENCES).not.toHaveProperty(cle);
  });
  it('déjà enregistrées : ignorées à la lecture, les autres préférences sont gardées', () => {
    const p = Preferences.parse({
      accueil: 'analytique',
      onglets: 'pastilles',
      boiteOutils: 'bleu-nuit',
      theme: 'sombre',
    });
    expect(p).toEqual({ ...DEFAULT_PREFERENCES, theme: 'sombre' });
  });
});
