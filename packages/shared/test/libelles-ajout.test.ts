/* Libellés des boutons d'ajout (décision du RSSI du 08/12/2026, « Au bout de la barre ») : verbe et objet, article accordé
   au genre du nom, jamais « Ajouter » seul ni le libellé du type collé au verbe en minuscules (« Ajouter audit »). */
import { describe, expect, it } from 'vitest';
import { GRC_KINDS, GRC_LABELS, GRC_LIBELLES_AJOUT, PLANS, TYPES_ACTION_PLAN } from '../src/index.js';

const DETERMINANT = /^(Ajouter|Démarrer|Planifier|Créer) (un|une|le|la|l’|mon|des) \S/u;

describe('table des libellés d’ajout des fiches', () => {
  it('couvre chaque type de GRC_LABELS, et rien d’autre', () => {
    expect(Object.keys(GRC_LIBELLES_AJOUT).sort()).toEqual(Object.keys(GRC_LABELS).sort());
    expect(Object.keys(GRC_LIBELLES_AJOUT).sort()).toEqual([...GRC_KINDS].sort());
  });

  it('verbe, article et objet ; jamais « Ajouter » seul ni sans article', () => {
    for (const k of GRC_KINDS) {
      const l = GRC_LIBELLES_AJOUT[k];
      expect(l, k).not.toBe('Ajouter');
      expect(l, k).toMatch(DETERMINANT);
      expect(l, k).not.toBe(`Ajouter ${GRC_LABELS[k].toLowerCase()}`);
      expect(l, k).not.toContain(':');
      expect(l, k).toBe(l.trim());
    }
  });

  it('accorde l’article au genre et garde les sigles en capitales', () => {
    expect(GRC_LIBELLES_AJOUT.swot).toBe('Ajouter une analyse SWOT');
    expect(GRC_LIBELLES_AJOUT.risk_study).toBe('Ajouter une étude EBIOS RM');
    expect(GRC_LIBELLES_AJOUT.audit).toBe('Ajouter une fiche d’audit');
    expect(GRC_LIBELLES_AJOUT.continuity_exercise).toBe('Ajouter une fiche d’exercice');
    expect(GRC_LIBELLES_AJOUT.business_asset).toBe('Ajouter une valeur métier');
    expect(GRC_LIBELLES_AJOUT.feared_event).toBe('Ajouter un événement redouté');
    expect(GRC_LIBELLES_AJOUT.continuity_plan).toBe('Ajouter un plan de continuité ou de reprise');
    expect(GRC_LIBELLES_AJOUT.nonconformity).toBe('Ajouter un constat');
    expect(GRC_LIBELLES_AJOUT.journey).toBe('Démarrer mon parcours');
  });
});

describe('libellés d’ajout des plans', () => {
  it('« Planifier » et l’objet du plan, un libellé par plan', () => {
    const libelles = TYPES_ACTION_PLAN.map((t) => PLANS[t].ajout);
    for (const l of libelles) expect(l).toMatch(/^Planifier (un|une) \S/u);
    expect(new Set(libelles).size).toBe(libelles.length);
    expect(PLANS.audit.ajout).toBe('Planifier un audit');
    expect(PLANS.exo.ajout).toBe('Planifier un exercice');
  });

  it('se distinguent de l’ajout au registre de la même page (audits, exercices)', () => {
    expect(PLANS.audit.ajout).not.toBe(GRC_LIBELLES_AJOUT.audit);
    expect(PLANS.exo.ajout).not.toBe(GRC_LIBELLES_AJOUT.continuity_exercise);
  });
});
