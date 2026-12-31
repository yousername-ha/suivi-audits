/* Vue « Scénarios » EBIOS RM de la carte des risques (ADR 0118, lot 3) : logique pure (tri par niveau résiduel, mesures
   distinctes, étape sans mesure en place, reste à faire avec l'échéance d'après l'action, une seule ligne ouverte) et rendu
   statique du tableau (forme ET mot pour chaque état, mêmes chiffres dans la ligne repliée et dans son détail, repli en
   texte libre). Données fictives, sans réseau ni base. */
import { MantineProvider } from '@mantine/core';
import type { Action, LigneScenario, MesureScenario, Module, NiveauScenario } from '@suivi/shared';
import { couleurRampe } from '@suivi/ui';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import {
  basculerLigne,
  compterMesures,
  etapesDeLigne,
  etudeParDefaut,
  filtrerLignes,
  mesuresDeLigne,
  niveauDeLigne,
  resteAFaire,
  trierLignes,
} from '../src/grc/scenarios-risques';
import { TableScenarios } from '../src/grc/ScenariosRisques';

vi.mock(import('../src/session'), async (originale) => ({
  ...(await originale()),
  useCan: () => (_m: Module, _a: Action) => true,
}));

const rendu = (n: ReactNode) => renderToStaticMarkup(createElement(MantineProvider, null, n));
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const niveau = (libelle: string, rang: number): NiveauScenario => ({ libelle, couleur: '#888888', rang, niveaux: 3 });
const ELEVE = niveau('Élevé', 2),
  MODERE = niveau('Modéré', 1),
  FAIBLE = niveau('Faible', 0);

function mesure(n: number, nom: string, etat: MesureScenario['etat'], extra: Partial<MesureScenario> = {}) {
  return { ref: `object:${uuid(n)}`, id: uuid(n), nom, etat, dueAt: '', porteur: null, actions: [], ...extra };
}
const M = {
  sauvegardes: mesure(1, 'Sauvegardes hors ligne', 'in_place'),
  authentification: mesure(2, 'Authentification forte', 'in_place'),
  cloisonnement: mesure(3, 'Cloisonnement de la télémaintenance', 'in_progress', {
    dueAt: '2027-02-01',
    porteur: { type: 'fonction', libelle: 'Responsable infrastructure' },
  }),
  sensibilisation: mesure(4, 'Sensibilisation des prestataires', 'planned', {
    porteur: { type: 'fonction', libelle: 'Pôle achats' },
    actions: [
      { id: uuid(91), nom: 'Former les prestataires', dueAt: '2026-12-29', ouverte: true },
      { id: uuid(92), nom: 'Ancienne campagne', dueAt: '2026-01-10', ouverte: false },
    ],
  }),
  blocage: mesure(5, 'Blocage des supports amovibles', ''),
  plan: mesure(6, 'Plan de continuité', 'in_progress'),
};
const mesures: Record<string, MesureScenario> = Object.fromEntries(Object.values(M).map((m) => [m.ref, m]));

function ligne(n: number, nom: string, extra: Partial<LigneScenario> = {}): LigneScenario {
  return {
    id: uuid(100 + n),
    type: 'operationnel',
    nom,
    strategiqueId: uuid(200 + n),
    source: { nom: 'Groupe cybercriminel fictif', objectif: 'Gain financier' },
    partiesPrenantes: ['Prestataire fictif'],
    biensSupports: ['Serveurs fictifs'],
    evenements: [
      {
        nom: 'Arrêt prolongé',
        valeurMetier: 'Activité fictive',
        gravite: { libelle: 'Critique', rang: 4 },
        consequences: 'Activité interrompue',
      },
    ],
    gravite: { libelle: 'Critique', rang: 4 },
    vraisemblance: { libelle: 'Quasi certain', rang: 4 },
    risques: [],
    etapes: [
      { phase: 'know', libelle: '', mesures: [] },
      { phase: 'enter', libelle: '', mesures: [] },
      { phase: 'find', libelle: '', mesures: [] },
      { phase: 'exploit', libelle: '', mesures: [] },
    ],
    protection: [],
    sequence: '',
    ...extra,
  };
}
const risque = (n: number, brut: NiveauScenario | null, residuel: NiveauScenario | null) => ({
  id: uuid(300 + n),
  nom: `Risque fictif ${n}`,
  code: `SC-0${n}`,
  brut,
  residuel,
});

/** Ligne du dessin : Connaître sans mesure en place (prévue seulement), Rentrer coupée, Trouver avec une mesure en
    cours seulement, Exploiter sans mesure ; protection citant aussi une mesure de prévention (doublon). */
const rancongiciel = ligne(1, 'Rançongiciel fictif par la télémaintenance', {
  risques: [risque(1, ELEVE, ELEVE)],
  etapes: [
    { phase: 'know', libelle: 'Repérage du prestataire', mesures: [M.sensibilisation.ref] },
    {
      phase: 'enter',
      libelle: 'Hameçonnage d’un technicien',
      mesures: [M.authentification.ref, M.sensibilisation.ref],
    },
    { phase: 'find', libelle: 'Rebond par la télémaintenance', mesures: [M.cloisonnement.ref] },
    { phase: 'exploit', libelle: 'Chiffrement', mesures: [M.blocage.ref, 'object:illisible'] },
  ],
  protection: [M.sauvegardes.ref, M.plan.ref, M.authentification.ref],
});
const libre = ligne(2, 'Altération fictive en texte libre', {
  risques: [risque(2, ELEVE, MODERE)],
  sequence: '1. Compromission. 2. Connexion. 3. Modification.',
  protection: [M.plan.ref],
});
const faible = ligne(3, 'Défiguration fictive', { risques: [risque(3, MODERE, FAIBLE)] });
const nonApprecie = ligne(4, 'Sabotage fictif', {});
const strategique = ligne(5, 'Saturation fictive', { type: 'strategique', strategiqueId: null, risques: [] });

describe('vue Scénarios : logique pure', () => {
  it('tri : niveau résiduel décroissant, puis brut ; non appréciés puis stratégiques en dernier', () => {
    expect(trierLignes([strategique, faible, nonApprecie, libre, rancongiciel]).map((l) => l.nom)).toEqual([
      'Rançongiciel fictif par la télémaintenance',
      'Altération fictive en texte libre',
      'Défiguration fictive',
      'Sabotage fictif',
      'Saturation fictive',
    ]);
    const deux = ligne(6, 'Deux risques', { risques: [risque(4, MODERE, FAIBLE), risque(5, ELEVE, MODERE)] });
    expect(niveauDeLigne(deux)).toMatchObject({ brut: ELEVE, residuel: MODERE, autres: 1 });
  });

  it('mesures distinctes et lisibles : sans doublon ni référence illisible, comptées par état', () => {
    const liste = mesuresDeLigne(rancongiciel, mesures);
    expect(liste.map((m) => m.nom)).toEqual([
      'Sensibilisation des prestataires',
      'Authentification forte',
      'Cloisonnement de la télémaintenance',
      'Blocage des supports amovibles',
      'Sauvegardes hors ligne',
      'Plan de continuité',
    ]);
    expect(compterMesures(liste)).toEqual({ total: 6, 'en-place': 2, 'en-cours': 2, prevue: 1, inconnu: 1 });
  });

  it('étapes : ordre EBIOS, une étape sans mesure « En place » est ouverte (même avec une mesure prévue ou en cours)', () => {
    const etapes = etapesDeLigne(rancongiciel, mesures);
    expect(etapes.map((e) => [e.phase.id, e.decrite, e.ouverte, e.mesures.length])).toEqual([
      ['know', true, true, 1],
      ['enter', true, false, 2],
      ['find', true, true, 1],
      ['exploit', true, true, 1],
    ]);
  });

  it('reste à faire : en cours et prévues, échéance propre sinon d’après l’action ouverte, triées par échéance', () => {
    const reste = resteAFaire(rancongiciel, mesures);
    expect(reste.map((r) => [r.mesure.nom, r.etat, r.echeance])).toEqual([
      ['Sensibilisation des prestataires', 'prevue', { date: '2026-12-29', dAprèsAction: 'Former les prestataires' }],
      ['Cloisonnement de la télémaintenance', 'en-cours', { date: '2027-02-01', dAprèsAction: null }],
      ['Plan de continuité', 'en-cours', null],
    ]);
  });

  it('recherche sans accent ni casse sur les éléments de la ligne et les mesures citées', () => {
    expect(filtrerLignes([rancongiciel, libre], mesures, 'TELEMAINTENANCE').map((l) => l.nom)).toEqual([
      'Rançongiciel fictif par la télémaintenance',
    ]);
    expect(filtrerLignes([rancongiciel, libre], mesures, 'plan de continuite')).toHaveLength(2);
    expect(filtrerLignes([rancongiciel, libre], mesures, '  ')).toHaveLength(2);
  });

  it('une seule ligne ouverte : ouvrir une ligne referme la précédente, la rouvrir la referme', () => {
    expect(basculerLigne(null, 'a')).toBe('a');
    expect(basculerLigne('a', 'b')).toBe('b');
    expect(basculerLigne('b', 'b')).toBeNull();
  });

  it('étude par défaut : la plus récemment évaluée', () => {
    const e = (id: string, name: string, assessedAt?: string) => ({ id, name, data: assessedAt ? { assessedAt } : {} });
    expect(etudeParDefaut([e('1', 'A', '2026-01-01'), e('2', 'B', '2026-11-14'), e('3', 'C')])?.id).toBe('2');
    expect(etudeParDefaut([])).toBeNull();
  });
});

describe('vue Scénarios : rendu du tableau', () => {
  const table = (ouverte: string | null, extra: Partial<Parameters<typeof TableScenarios>[0]> = {}) =>
    rendu(
      createElement(TableScenarios, {
        lignes: trierLignes([libre, rancongiciel, strategique]),
        mesures,
        ouverte,
        onBascule: () => {},
        limite: 12,
        onSuite: () => {},
        peutModifier: true,
        onOuvrir: () => {},
        ...extra,
      }),
    );

  it('repliée : aucune ligne ouverte, chiffres « N en place sur M » de chaque ligne', () => {
    const html = table(null);
    expect(html.match(/aria-expanded="true"/g)).toBeNull();
    expect(html.match(/aria-expanded="false"/g)).toHaveLength(3);
    expect(html).toContain('2 en place sur 6');
    expect(html).toContain('0 en place sur 1');
    expect(html).toContain('Mode opératoire à décrire');
    expect(html).toContain('dont 1 scénario stratégique à décliner');
    // Bande du niveau résiduel par attribut SVG, sans style en ligne, sur la rampe graduée des niveaux (mode clair).
    expect(html).toContain(`fill="${couleurRampe('#888888', ELEVE.rang!, 3, 'clair').fond}"`);
    expect(html).toContain(`fill="${couleurRampe('#888888', MODERE.rang!, 3, 'clair').fond}"`);
    expect(html).not.toContain('style=');
  });

  it('ouverte : une seule ligne, chaque état par la forme ET le mot, étape sans mesure en place signalée', () => {
    const html = table(rancongiciel.id);
    expect(html.match(/aria-expanded="true"/g)).toHaveLength(1);
    expect(html.match(/class="ris-scen__detail"/g)).toHaveLength(1);
    for (const [forme, mot] of [
      ['en-place', 'en place'],
      ['en-cours', 'en cours'],
      ['prevue', 'prévue'],
      ['inconnu', 'état non renseigné'],
    ])
      expect(html, forme).toMatch(
        new RegExp(
          `ris-scen__forme--${forme}"[^>]*></span><span class="ris-scen__mesure-texte">.*?<span class="ris-scen__mesure-etat">${mot}</span>`,
        ),
      );
    expect(html.match(/data-trait="pointille"/g)).toHaveLength(3);
    expect(html.match(/Aucune mesure en place/g)).toHaveLength(3);
    // Concordance : mêmes chiffres dans la ligne repliée et dans le détail.
    expect(html).toContain('2 en place sur 6');
    expect(html).toContain('6 mesures distinctes : 2 en place, 2 en cours, 1 prévue, 1 sans état.');
    // Reste à faire : porteur et échéance, dont celle reprise de l'action liée.
    expect(html).toContain('3 mesures');
    expect(html).toContain('<span title="Action : Former les prestataires">29/12/2026 d’après l’action</span>');
    expect(html).toContain('title="Action : Former les prestataires"');
    expect(html).toContain('Responsable infrastructure');
    expect(html).toContain('01/02/2027');
    expect(html).toContain('sans échéance');
  });

  it('texte libre : séquence affichée et invitation à structurer, lien vers la fiche seulement si modifiable', () => {
    const html = table(libre.id);
    expect(html).toContain('Séquence d’attaque (texte libre)');
    expect(html).toContain('1. Compromission. 2. Connexion. 3. Modification.');
    expect(html).toContain('n’est pas encore structuré en étapes');
    expect(html).toContain('Structurer le mode opératoire');
    expect(html).not.toContain('1 · Connaître');
    expect(table(libre.id, { peutModifier: false })).not.toContain('Structurer le mode opératoire');
  });

  it('noms coupés : nom complet au survol (attribut title)', () => {
    const html = table(null);
    expect(html).toContain('title="Groupe cybercriminel fictif"');
    expect(html).toContain('title="Prestataire fictif"');
  });

  it('« Afficher la suite » au-delà de la limite', () => {
    const html = table(null, { limite: 2 });
    expect(html).toContain('2 scénarios sur 3');
    expect(html).toContain('Afficher la suite');
    expect(table(null)).not.toContain('Afficher la suite');
  });
});
