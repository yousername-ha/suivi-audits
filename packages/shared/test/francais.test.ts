/* Typographie française des textes affichés et champs de date en heure de Paris (critique Verre, constats F7, F36, F38 et
   F67, 11/12/2026). */
import { describe, expect, it } from 'vitest';
import {
  accord,
  champDateHeureParis,
  finDuJourParis,
  fmtJour,
  instantDepuisChampParis,
  jourDuChamp,
  jourFr,
  nombreFr,
  pluriel,
  pourcentage,
} from '../src/index.js';

const FINE = ' ';

describe('pluriels accordés (F36)', () => {
  it('singulier pour 0 et 1, pluriel à partir de 2 ; jamais « (s) »', () => {
    expect(pluriel(0, 'incident')).toBe('0 incident');
    expect(pluriel(1, 'incident')).toBe('1 incident');
    expect(pluriel(2, 'incident')).toBe('2 incidents');
    expect(pluriel(3, 'nouveau jour', 'nouveaux jours')).toBe('3 nouveaux jours');
    expect(pluriel(1, 'nouveau jour', 'nouveaux jours')).toBe('1 nouveau jour');
    expect(accord(1, 'ouverte')).toBe('ouverte');
    expect(accord(5, 'ouverte')).toBe('ouvertes');
    expect(pluriel(4, 'risque')).not.toContain('(s)');
  });

  it('nombres au format français : milliers séparés par une espace fine insécable', () => {
    expect(nombreFr(1234)).toBe(`1${FINE}234`);
    expect(pluriel(1234, 'machine')).toBe(`1${FINE}234 machines`);
    expect(nombreFr(2.5)).toBe('2,5');
  });
});

describe('pourcentages au format unique (F67)', () => {
  it('« 60 % » avec une espace fine insécable, jamais collé', () => {
    expect(pourcentage(60)).toBe(`60${FINE}%`);
    expect(pourcentage(0)).toBe(`0${FINE}%`);
    expect(pourcentage(100)).toBe(`100${FINE}%`);
    expect(pourcentage(66.666)).toBe(`67${FINE}%`);
    expect(pourcentage(87.5, 1)).toBe(`87,5${FINE}%`);
    expect(pourcentage(60)).not.toMatch(/\d%/);
  });
});

describe('date seule en jj/mm/aaaa (F38)', () => {
  it('un jour se lit tel quel, sans heure par défaut', () => {
    expect(jourFr('2026-12-11')).toBe('11/12/2026');
    expect(fmtJour('2026-12-11')).toBe('11/12/2026');
  });

  it('un instant donne son jour civil à Paris (et non le jour UTC, ni la date ISO brute)', () => {
    expect(jourFr('2026-11-24T23:30:00Z')).toBe('25/11/2026');
    expect(jourFr('2026-07-14T12:00:00.000Z')).toBe('14/07/2026');
    expect(fmtJour('2027-01-14T08:00:00.000Z')).toBe('14/01/2027');
  });

  it('vide sans valeur ou pour une valeur illisible', () => {
    expect(jourFr(null)).toBe('');
    expect(jourFr(undefined)).toBe('');
    expect(jourFr('')).toBe('');
    expect(jourFr('pas une date')).toBe('');
    expect(fmtJour(null)).toBe('');
  });
});

describe('champs de date en heure de Paris (F7)', () => {
  it('un instant UTC s’affiche à l’heure de Paris dans un champ « datetime-local »', () => {
    expect(champDateHeureParis('2026-12-11T08:00:00.000Z')).toBe('2026-12-11T09:00');
    expect(champDateHeureParis('2026-07-14T08:00:00.000Z')).toBe('2026-07-14T10:00');
    expect(champDateHeureParis('2026-11-24T23:30:00Z')).toBe('2026-11-25T00:30');
    expect(champDateHeureParis(null)).toBe('');
    expect(champDateHeureParis('n’importe quoi')).toBe('');
  });

  it('une saisie à l’heure de Paris s’enregistre en UTC (hiver UTC+1, été UTC+2)', () => {
    expect(instantDepuisChampParis('2026-12-11T09:00')).toBe('2026-12-11T08:00:00.000Z');
    expect(instantDepuisChampParis('2026-07-14T10:00')).toBe('2026-07-14T08:00:00.000Z');
    expect(instantDepuisChampParis('2026-11-25T00:30')).toBe('2026-11-24T23:30:00.000Z');
  });

  it('aller-retour exact, y compris autour des changements d’heure', () => {
    for (const iso of [
      '2026-03-29T00:59:00.000Z',
      '2026-03-29T01:00:00.000Z',
      '2026-10-25T00:30:00.000Z',
      '2026-10-25T01:30:00.000Z',
      '2026-01-01T23:00:00.000Z',
    ]) {
      const v = champDateHeureParis(iso);
      expect(champDateHeureParis(instantDepuisChampParis(v))).toBe(v);
    }
    // Heure en double au passage à l'heure d'hiver : une seule des deux est retenue, sans erreur.
    expect(champDateHeureParis(instantDepuisChampParis('2026-10-25T02:30'))).toBe('2026-10-25T02:30');
  });

  it('saisie vide ou invalide : null', () => {
    expect(instantDepuisChampParis('')).toBeNull();
    expect(instantDepuisChampParis('2026-02-31T10:00')).toBeNull();
    expect(instantDepuisChampParis('2026-12-11')).toBeNull();
  });

  it('champ « date » : un jour reste tel quel, un instant donne son jour de Paris', () => {
    expect(jourDuChamp('2026-12-11')).toBe('2026-12-11');
    expect(jourDuChamp('2026-11-24T23:30:00Z')).toBe('2026-11-25');
    expect(jourDuChamp(null)).toBe('');
    expect(jourDuChamp(42)).toBe('');
  });

  it('fin du jour choisi à Paris, pour une borne « état au … »', () => {
    expect(finDuJourParis('2026-12-11')).toBe('2026-12-11T22:59:59.999Z');
    expect(finDuJourParis('2026-07-14')).toBe('2026-07-14T21:59:59.999Z');
    expect(finDuJourParis('2026-13-01')).toBeNull();
  });
});
