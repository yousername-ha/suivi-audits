/* Style d'instance « Verre » (refonte verre, lot 1, décision du RSSI du 26/11/2026), devenu le style unique et officiel de
   l'application (décision du RSSI du 15/12/2026, ADR 0121) : « sage » et « clair » sont retirés ; une valeur enregistrée
   auparavant (sage, clair, absente) est relue comme « verre », sans erreur. Réglage d'apparence sans migration (JSON des
   réglages). */
import { describe, expect, it } from 'vitest';
import { ApparenceSettings, MeOut, SETTINGS_SCHEMAS, SETTINGS_WRITE, STYLE_DEFAUT, STYLES } from '../src/index.js';

const apparence = { theme: 'sombre', densite: 'normale' } as const;

describe('apparence : style « Verre », style unique', () => {
  it('un seul style, « verre », par défaut', () => {
    expect(STYLES).toEqual(['verre']);
    expect(STYLE_DEFAUT).toBe('verre');
    expect(ApparenceSettings.parse(apparence).style).toBe('verre');
  });
  it('« verre » est accepté par le réglage et par /api/auth/me', () => {
    expect(ApparenceSettings.parse({ ...apparence, style: 'verre' }).style).toBe('verre');
    expect(SETTINGS_SCHEMAS.apparence.parse({ ...apparence, style: 'verre' }).style).toBe('verre');
    const me = MeOut.shape.appearance;
    expect(me.parse({ ...apparence, style: 'verre', fenetres: 'barre' }).style).toBe('verre');
  });
  it('les anciens styles (« sage », « clair ») et l’absence de style sont relus comme « verre », sans erreur', () => {
    for (const style of ['sage', 'clair', undefined]) {
      expect(ApparenceSettings.parse({ ...apparence, style }).style, String(style)).toBe('verre');
      expect(SETTINGS_SCHEMAS.apparence.parse({ ...apparence, style }), String(style)).toEqual({
        ...apparence,
        style: 'verre',
        fenetres: 'barre',
      });
      expect(MeOut.shape.appearance.parse({ ...apparence, style, fenetres: 'barre' }).style, String(style)).toBe(
        'verre',
      );
    }
  });
  it('une valeur inconnue reste refusée', () => {
    for (const style of ['Verre', 'VERRE', 'glass', 'verre ', 'Sage', '', 1, null])
      expect(ApparenceSettings.safeParse({ ...apparence, style }).success, String(style)).toBe(false);
    expect(MeOut.shape.appearance.safeParse({ ...apparence, style: 'glass', fenetres: 'barre' }).success).toBe(false);
  });
  it('réglé avec le droit qui règle déjà l’apparence (aucun droit élargi)', () => {
    expect(SETTINGS_WRITE.apparence).toBe('parametres:modifier');
  });
});
