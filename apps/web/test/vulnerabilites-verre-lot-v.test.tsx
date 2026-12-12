/* Critique Verre, lot V (11/12/2026), module Vulnérabilités : adresse qui suit filtres et fiche ouverte (F27), langue des
   textes repris des sources (F108), guillemets tenus à leur mot (F92), libellé « Aucune correction » (F90), colonne
   « Niveau » des alertes masquée quand elle est la même partout (F91), onglets en trois groupes et libellé stable (F19,
   F26), état vide unique des tendances (F32), source en une seule étiquette (F29), bouton « Machines » retiré de « Failles
   détectées » (F96), et règles de style du lot (F20, F28, F30, F31, F46, F83, F84). Données entièrement fictives. */
import { MantineProvider } from '@mantine/core';
import {
  type AlerteVulnerabiliteDto,
  libelleDansLesDelais,
  MESURES_VIDES,
  pointsParJour,
  agregerParSemaine,
  tendanceSituation,
  type TendancesDto,
} from '@suivi/shared';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { GROUPES_ONGLETS, rubriquesParGroupe } from '../src/components/OngletsRubriques';
import { FAMILLES } from '../src/navigation';
import { avecParametres, ficheOuverteIci } from '../src/vulnerabilites/adresse';
import { AlertesTable, libelleNiveauCommun, niveauCommun } from '../src/vulnerabilites/Alertes';
import {
  FILTRES_CONSTATS_VIDES,
  FILTRES_MACHINES_VIDES,
  filtresDepuisAdresse,
  type FiltresMachines,
  filtresMachinesDepuisAdresse,
  modifsFiltresConstats,
  modifsFiltresMachines,
} from '../src/vulnerabilites/failles';
import { filtresDepuisAdresse as rolePerimetreGroupe } from '../src/vulnerabilites/perimetres';
import { ouvertureConstat, ouvertureDeclaree } from '../src/vulnerabilites/recherche';
import { NoteSilene } from '../src/vulnerabilites/SurfaceSilene';
import { instantanesLus, TendancesVue } from '../src/vulnerabilites/Tendances';
import { pointsAffiches } from '../src/vulnerabilites/tendances';
import { guillemetsInsecables, langueSource } from '../src/vulnerabilites/typographie';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(ICI, '../src');
const UI = path.resolve(ICI, '../../../packages/ui/src');
const lire = (...p: string[]) => readFileSync(path.join(...p), 'utf8');
const rendre = (n: ReactNode) =>
  renderToStaticMarkup(
    createElement(
      MemoryRouter,
      null,
      createElement(MantineProvider, { withCssVariables: false, withGlobalClasses: false }, n),
    ),
  );
const rien = () => undefined;
const UUID = '00000000-0000-4000-8000-0000000000c1';

describe('F27 : adresse des écrans Failles, Machines et Alertes', () => {
  it('avecParametres : modifie les paramètres donnés, retire les vides, garde les autres', () => {
    const p = avecParametres('?q=openssl&vue=declarees&page=2', { q: 'nginx', vue: '', page: null, gravite: 'high' });
    expect(p.get('q')).toBe('nginx');
    expect(p.has('vue')).toBe(false);
    expect(p.has('page')).toBe(false);
    expect(p.get('gravite')).toBe('high');
    expect(avecParametres(new URLSearchParams('constat=x&q=a'), { constat: undefined }).toString()).toBe('q=a');
  });

  it('ficheOuverteIci : seule l’entrée ajoutée par l’ouverture d’une fiche est reconnue', () => {
    expect(ficheOuverteIci({ vulnerabilitesFicheOuverte: true })).toBe(true);
    expect(ficheOuverteIci({ vulnerabilitesFicheOuverte: 'oui' })).toBe(false);
    expect(ficheOuverteIci(null)).toBe(false);
    expect(ficheOuverteIci(undefined)).toBe(false);
    expect(ficheOuverteIci({ autre: true })).toBe(false);
  });

  it('filtres de Failles : écrits puis relus à l’identique, un filtre vide retire son paramètre', () => {
    const f = {
      ...FILTRES_CONSTATS_VIDES,
      q: ' openssl ',
      priorite: 'P1' as const,
      exploite: true,
      nonMaintenu: true,
      finSupport: true,
    };
    const adresse = avecParametres('?constat=' + UUID, modifsFiltresConstats(f));
    expect(adresse.get('q')).toBe('openssl');
    expect(adresse.get('constat')).toBe(UUID);
    expect(adresse.has('gravite')).toBe(false);
    expect(filtresDepuisAdresse(adresse)).toEqual({ ...f, q: 'openssl' });
    // Retour aux filtres vides : plus aucun paramètre de filtre, la fiche reste ouverte.
    expect(avecParametres(adresse, modifsFiltresConstats(FILTRES_CONSTATS_VIDES)).toString()).toBe(`constat=${UUID}`);
  });

  it('filtres de Machines : écrits puis relus à l’identique ; valeur inconnue ignorée', () => {
    const f: FiltresMachines = {
      ...FILTRES_MACHINES_VIDES,
      q: 'srv-web',
      role: 'front',
      perimetre: 'aucun',
      groupe: 'aucun',
      finSupport: true,
      acr: '',
      aes: '',
    };
    const adresse = avecParametres('', modifsFiltresMachines(f));
    expect(adresse.get('finSupport')).toBe('oui');
    expect(adresse.has('acr')).toBe(false);
    expect(filtresMachinesDepuisAdresse(adresse, rolePerimetreGroupe)).toEqual(f);
    const inconnu = filtresMachinesDepuisAdresse(
      new URLSearchParams('acr=zzz&aes=zzz&finSupport=non'),
      rolePerimetreGroupe,
    );
    expect(inconnu.acr).toBe('');
    expect(inconnu.aes).toBe('');
    expect(inconnu.finSupport).toBe(false);
  });

  it('fiches de Failles : constat et faille déclarée lus dans l’adresse, identifiant mal formé écarté', () => {
    expect(ouvertureConstat(new URLSearchParams(`constat=${UUID}`))).toBe(UUID);
    expect(ouvertureDeclaree(new URLSearchParams(`declaree=${UUID}`))).toBe(UUID);
    expect(ouvertureDeclaree(new URLSearchParams('declaree=pas-un-identifiant'))).toBeNull();
    expect(ouvertureDeclaree(new URLSearchParams(''))).toBeNull();
  });

  it('les trois écrans tirent filtres et fiche de l’adresse (useAdresseModule)', () => {
    for (const f of ['FaillesDetectees.tsx', 'Machines.tsx', 'Alertes.tsx']) {
      const source = lire(SRC, 'vulnerabilites', f);
      expect(source, f).toContain('useAdresseModule()');
      expect(source, f).toMatch(/\bfermer\('/);
      expect(source, f).toMatch(/\bouvrir\('/);
    }
  });
});

describe('F108 et F92 : langue et typographie', () => {
  it('langueSource : anglais pour un intitulé sans marque du français, rien sinon', () => {
    expect(langueSource('Fictional Product Remote Code Execution')).toBe('en');
    expect(langueSource('Exécution de code à distance dans un produit fictif')).toBeUndefined();
    expect(langueSource('Mise à jour requise')).toBeUndefined();
    expect(langueSource('Corriger avant la fin du mois : produit fictif')).toBeUndefined();
    expect(langueSource('l’exploitation est avérée')).toBeUndefined();
    expect(langueSource('')).toBeUndefined();
    expect(langueSource(null)).toBeUndefined();
    expect(langueSource(undefined)).toBeUndefined();
  });

  it('guillemetsInsecables : espace fine insécable à l’intérieur des guillemets', () => {
    expect(guillemetsInsecables('ajoutez « Silène, import de fichier » dans « Intégrations ».')).toBe(
      'ajoutez « Silène, import de fichier » dans « Intégrations ».',
    );
    expect(guillemetsInsecables('sans guillemets')).toBe('sans guillemets');
  });

  it('Note Silène : le nom n’est plus répété à côté de la pastille', () => {
    const html = rendre(createElement(NoteSilene, { notes: [], peutConfigurer: true }));
    expect(html).toContain('Note Silène (ANSSI)');
    expect(html).not.toContain('ps__nom');
    expect(lire(SRC, 'vulnerabilites', 'SurfaceExterne.tsx')).not.toContain('source="algolighthouse" avecNom');
  });
});

describe('F90 : colonne « Dans les délais »', () => {
  it('« Aucune correction » quand rien n’a été corrigé, « Sans délai » seulement pour des corrections sans délai', () => {
    expect(libelleDansLesDelais({ nombre: 0, avecDelai: 0, dansLesDelais: 0 })).toBe('Aucune correction');
    expect(libelleDansLesDelais({ nombre: 3, avecDelai: 0, dansLesDelais: 0 })).toBe('Sans délai');
    expect(libelleDansLesDelais({ nombre: 4, avecDelai: 4, dansLesDelais: 3 })).toBe('3 sur 4');
  });
});

const alerte = (a: Partial<AlerteVulnerabiliteDto> = {}): AlerteVulnerabiliteDto => ({
  id: '00000000-0000-4000-8000-0000000000a1',
  cle: 'CVE-2099-97001',
  cve: 'CVE-2099-97001',
  titre: 'Fictional Product Remote Code Execution',
  produit: 'Produit fictif',
  niveau: 'critique',
  priorite: { niveau: 'P1', faits: [{ fait: 'exploitation', sources: ['kev'] }] },
  presences: ['detectee'],
  exploitation: [{ source: 'kev', le: '2099-11-01T00:00:00.000Z' }],
  etat: 'ouverte',
  ouverteLe: '2099-11-15T05:31:00.000Z',
  critiqueLe: '2099-11-15T05:31:00.000Z',
  majLe: '2099-11-15T05:31:00.000Z',
  priseEnCompte: null,
  cloture: null,
  notifiee: true,
  machines: { lisibles: 1, horsLecture: false },
  actifs: { lisibles: 0, horsLecture: false },
  produits: 0,
  risqueAccepte: false,
  version: 1,
  ...a,
});

describe('F91 : colonne « Niveau » des alertes', () => {
  const B = '00000000-0000-4000-8000-0000000000b2';
  it('niveau commun et libellé au-dessus de la liste', () => {
    expect(niveauCommun([])).toBeNull();
    expect(niveauCommun([alerte(), alerte({ id: B })])).toBe('critique');
    expect(niveauCommun([alerte(), alerte({ id: B, niveau: 'simple' })])).toBeNull();
    expect(libelleNiveauCommun([alerte(), alerte({ id: B })])).toBe(' · toutes de niveau critique');
    expect(libelleNiveauCommun([alerte()])).toBe(' · de niveau critique');
    expect(libelleNiveauCommun([alerte(), alerte({ id: B })], 40)).toBe(
      ' · niveau critique pour toutes celles de cette page',
    );
    expect(libelleNiveauCommun([alerte(), alerte({ id: B, niveau: 'simple' })])).toBe('');
  });

  it('colonne masquée quand le niveau est le même partout, montrée sinon', () => {
    const memes = rendre(createElement(AlertesTable, { alertes: [alerte(), alerte({ id: B })], onOuvrir: rien }));
    expect(memes).not.toContain('>Niveau</th>');
    expect(memes).toContain('>Faille</th>');
    const melees = rendre(
      createElement(AlertesTable, { alertes: [alerte(), alerte({ id: B, niveau: 'simple' })], onOuvrir: rien }),
    );
    expect(melees).toContain('>Niveau</th>');
  });
});

describe('F19 et F26 : onglets du module', () => {
  const vuln = FAMILLES.flatMap((f) => f.destinations).find((d) => d.id === 'vulnerabilites');
  it('trois groupes nommés, chaque rubrique dans un seul groupe, aucune ajoutée ni retirée', () => {
    expect(GROUPES_ONGLETS.map((g) => g.libelle)).toEqual(['Suivi', 'Veille et détection', 'Réglages']);
    expect(vuln).toBeDefined();
    const rubriques = vuln!.rubriques;
    const blocs = rubriquesParGroupe(rubriques);
    expect(blocs.map((b) => b.groupe?.id ?? null)).toEqual(['suivi', 'detection', 'reglages']);
    const ids = blocs.flatMap((b) => b.rubriques.map((r) => r.id));
    expect([...ids].sort()).toEqual(rubriques.map((r) => r.id).sort());
    expect(new Set(ids).size).toBe(ids.length);
    expect(blocs[0]!.rubriques.map((r) => r.id)).toContain('vulnerabilites-vue');
    expect(blocs[0]!.rubriques.map((r) => r.id)).toContain('vulnerabilites-alertes');
    expect(blocs[2]!.rubriques.map((r) => r.id)).toEqual(['vulnerabilites-priorite', 'vulnerabilites-masque']);
    // Adresses inchangées : chaque rubrique garde la sienne.
    expect(blocs.flatMap((b) => b.rubriques.map((r) => r.to)).sort()).toEqual(rubriques.map((r) => r.to).sort());
  });

  it('une destination sans groupe garde un seul bloc, dans l’ordre du menu', () => {
    const autres = [{ id: 'risques' }, { id: 'etudes' }, { id: 'carte' }];
    expect(rubriquesParGroupe(autres)).toEqual([{ groupe: null, rubriques: autres }]);
  });

  it('libellé court affiché que l’onglet soit actif ou non ; groupes rendus en role="group"', () => {
    const source = lire(SRC, 'components', 'OngletsRubriques.tsx');
    expect(source).toContain('{presentation.libelleCourt ?? r.label}');
    expect(source).not.toContain('active ? r.label : (presentation.libelleCourt ?? r.label)');
    expect(source).toContain('role="group"');
  });
});

describe('F32 : un seul état vide pour les tendances', () => {
  const vue = (jours: TendancesDto['jours'], depuis: string | null): TendancesDto => ({
    periode: 30,
    granularite: 'jour',
    du: '2099-11-15',
    au: '2099-11-18',
    perimetre: { id: null, nom: null, aucun: false },
    depuis,
    jours,
    semaines: agregerParSemaine(jours),
    tendance: tendanceSituation(jours),
    perimetres: [],
    sansPerimetre: false,
    retentionAns: 3,
    calculeLe: '2099-11-18T09:00:00.000Z',
  });
  const un = pointsParJour(
    [{ jour: '2099-11-17', niveau: 2, mesures: { ...MESURES_VIDES, p1: 1, machines: null, actifs: null } }],
    '2099-11-15',
    '2099-11-18',
  );

  it('instantanesLus compte les jours qui ont un instantané', () => {
    expect(instantanesLus(pointsAffiches(vue(un, '2099-11-17')))).toBe(1);
    expect(instantanesLus(pointsAffiches(vue([], null)))).toBe(0);
  });

  it('un seul instantané : un seul message, ni courbe ni tableau de tirets', () => {
    const html = rendre(createElement(TendancesVue, { v: vue(un, '2099-11-17') }));
    expect(html).toContain('Pas encore de tendance à tracer');
    expect(html).toContain('un seul jour de la période a un instantané');
    expect(html).toContain('dès que deux jours en ont un');
    expect(html).not.toContain('<table');
    expect(html).not.toContain('<svg');
    expect((html.match(/Pas encore de tendance/g) ?? []).length).toBe(1);
  });

  it('aucun instantané : le même état vide', () => {
    const html = rendre(createElement(TendancesVue, { v: vue([], null) }));
    expect(html).toContain('Pas encore de tendance à tracer');
    expect(html).toContain('Aucun instantané encore');
    expect(html).not.toContain('<table');
  });
});

describe('F29 et F96 : Failles détectées', () => {
  const source = lire(SRC, 'vulnerabilites', 'FaillesDetectees.tsx');
  it('plus de bouton « Machines » dans l’en-tête', () => {
    expect(source).not.toMatch(/to="\/vulnerabilites\/machines"/);
    expect(source).not.toMatch(/actions=\{/);
  });
  it('liste dense', () => {
    expect(source).toContain('className="vu-failles" verticalSpacing="2xs"');
  });
});

describe('règles de style du lot (Verre, clair et sombre)', () => {
  const typo = lire(UI, 'verre-typo.css');
  const recherche = lire(UI, 'neon-recherche.css');
  it('F28 : en sombre, puces du module en nuance 3, fenêtres comprises', () => {
    const verre = lire(UI, 'verre.css');
    const bloc = verre.slice(verre.indexOf('constat F28'), verre.indexOf('En-tête de la coquille'));
    expect(bloc).toContain("html[data-style='verre'][data-mantine-color-scheme='dark']");
    expect(bloc).toContain('.mantine-Modal-root');
    for (const t of ['red', 'orange', 'violet', 'suivi'])
      expect(bloc).toContain(`--mantine-color-${t}-light-color: var(--mantine-color-${t}-3)`);
  });
  it('F30 et F83 : orbites masquées, libellé sous l’arc, plus de carré devant l’étiquette', () => {
    expect(typo).toMatch(/\.vu-reacteur \.vu-reacteur__orbites \{\s*display: none;/);
    expect(typo).toMatch(/\.vu-niveau\s+\.pc-niveau__libelle:not\(#_\) \{\s*position: static;/);
    expect(typo).toMatch(/\.poste__tete \.pc-etiquette:first-child::before \{\s*content: none;/);
  });
  it('F20 : la loupe garde une place fixe, le champ ouvert passe en surimpression', () => {
    expect(recherche).toMatch(/\.entete-module > \.rv:not\(#_\) \{\s*flex: none;/);
    expect(recherche).toMatch(/\.entete-module > \.rv > \.rv__champ \{\s*position: absolute;/);
  });
  it('F46 : le lien « ouvrir » de la recherche prend la variante des liens d’action', () => {
    expect(lire(UI, 'verre-lisibilite.css')).toContain('.rv__ouvrir');
  });
  it('F31 et F84 : légende repliable, initiales des gravités, largeur commune des graphiques', () => {
    expect(lire(UI, 'neon-parc.css')).toContain('.parc-legende-repli > summary');
    expect(lire(UI, 'neon-tendances.css')).toMatch(/\.vt-bloc \{[^}]*max-inline-size: 60em/);
    expect(lire(SRC, 'vulnerabilites', 'Tendances.tsx')).toContain('axesHors={verre}');
  });
});
