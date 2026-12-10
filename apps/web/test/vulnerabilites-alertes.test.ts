/* Module Vulnérabilités (ADR 0100, lot V6) : alertes, côté interface. Fenêtre d'alerte critique (rôle alertdialog, nom et
   description accessibles, contenu, réservée au rôle RSSI depuis le 10/12/2026, entrée sans déplacement, plusieurs alertes bornées, aucun style en ligne, aucun nom),
   liste et fiche d'une alerte, rappel de l'en-tête du module, adresses de l'API, mise à l'écart pour la session, aide et
   menu. Données entièrement fictives. */
import { MantineProvider } from '@mantine/core';
import { type AlerteVulnerabiliteDto } from '@suivi/shared';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { HELP_ARTICLES } from '../src/help';
import { FAMILLES } from '../src/navigation';
import {
  AlertesTable,
  FicheAlerte,
  filtresDepuisAdresse,
  RappelAlertesCritiquesVue,
} from '../src/vulnerabilites/Alertes';
import { alertesDeLaFenetre, FenetreAlerteCritiqueVue, motifCourt } from '../src/vulnerabilites/FenetreAlerteCritique';
import {
  lienFicheAlerte,
  resumePresence,
  resumeSuiviAlerte,
  urlAlertes,
  urlFenetre,
  urlPriseEnCompte,
} from '../src/vulnerabilites/alertes';
import { ecarter, ecartees, marqueAlerte, oublierEcartees } from '../src/vulnerabilites/alertes-session';

const ICI = path.dirname(fileURLToPath(import.meta.url));
// Fournisseur réglé comme l'application sous la CSP (ADR 0006) : aucune balise <style> injectée.
const rendre = (n: ReactNode) =>
  renderToStaticMarkup(
    createElement(
      MemoryRouter,
      null,
      createElement(MantineProvider, { withCssVariables: false, withGlobalClasses: false }, n),
    ),
  );
const rien = () => undefined;
const alerte = (a: Partial<AlerteVulnerabiliteDto> = {}): AlerteVulnerabiliteDto => ({
  id: '00000000-0000-4000-8000-0000000000a1',
  cle: 'CVE-2026-90001',
  risqueAccepte: false,
  cve: 'CVE-2026-90001',
  titre: 'Fictional Product Remote Code Execution',
  produit: 'Produit fictif',
  niveau: 'critique',
  priorite: {
    niveau: 'P1',
    faits: [
      { fait: 'exploitation', sources: ['kev', 'cert-fr'] },
      { fait: 'presence', presence: 'detectee' },
    ],
  },
  presences: ['detectee'],
  exploitation: [
    { source: 'kev', le: '2026-11-01T00:00:00.000Z' },
    { source: 'cert-fr', le: '2026-11-02T00:00:00.000Z' },
  ],
  etat: 'ouverte',
  ouverteLe: '2026-11-15T05:31:00.000Z',
  critiqueLe: '2026-11-15T05:31:00.000Z',
  majLe: '2026-11-15T05:31:00.000Z',
  priseEnCompte: null,
  cloture: null,
  notifiee: true,
  machines: { lisibles: 14, horsLecture: false },
  actifs: { lisibles: 0, horsLecture: false },
  produits: 0,
  version: 1,
  ...a,
});
const fenetre = (props: Partial<Parameters<typeof FenetreAlerteCritiqueVue>[0]> = {}) =>
  rendre(
    createElement(FenetreAlerteCritiqueVue, {
      alertes: [alerte()],
      total: 1,
      peutPrendreEnCompte: true,
      onPrendreEnCompte: rien,
      onPlusTard: rien,
      onOuvrir: rien,
      ...props,
    }),
  );
const boutons = (html: string) => [...html.matchAll(/<button[^>]*>([\s\S]*?)<\/button>/gi)].map((m) => texte(m[1]!));
/** Texte lisible d'un fragment rendu : les balises sont retirées jusqu'à ce qu'il n'en reste plus aucune. */
const texte = (html: string) => {
  let reste = html;
  let avant: string;
  do {
    avant = reste;
    reste = reste.replace(/<[^>]*>/g, '');
  } while (reste !== avant);
  return reste
    .replace(/&#x27;|&#39;/g, '’')
    .replace(/\s+/g, ' ')
    .trim();
};

describe('fenêtre d’alerte critique', () => {
  it('rôle alertdialog, modale, nom et description accessibles reliés', () => {
    const html = fenetre();
    expect(html).toMatch(/role="alertdialog"/i);
    expect(html).toMatch(/aria-modal="true"/i);
    const nom = /aria-labelledby="([^"]+)"/i.exec(html)![1]!;
    const description = /aria-describedby="([^"]+)"/i.exec(html)![1]!;
    expect(html).toContain(`id="${nom}"`);
    expect(html).toContain(`id="${description}"`);
    expect(html).toMatch(/<h2[^>]*>Faille exploitée présente chez nous<\/h2>/i);
    // Bandes diagonales et pictogramme : décoratifs, cachés des lecteurs d'écran.
    expect(html.match(/class="ac-bande" aria-hidden="true"/gi)).toHaveLength(2);
    expect(html).toMatch(/class="ac-signal" aria-hidden="true"/i);
  });

  it('contenu : priorité, titre, CVE, produit, présence, sources de l’exploitation, heure', () => {
    const t = texte(fenetre());
    expect(t).toContain('Alerte critique · priorité P1');
    expect(t).toContain('Fictional Product Remote Code Execution · CVE-2026-90001 · produit : Produit fictif');
    expect(t).toContain('Machines touchées14');
    expect(t).toContain('Détectée par Tenable');
    expect(t).toContain('ExploitationAvérée');
    expect(t).toContain('catalogue KEV · alerte du CERT-FR');
    expect(t).toContain('Reçue');
  });

  it('exploitation selon les faits de l’alerte : « Avérée » avec ses sources, sinon « Non avérée » et le motif de la P1', () => {
    // Exploitation avérée : sources nommées, aucun « Non avérée ».
    const averee = texte(fenetre());
    expect(averee).toContain('ExploitationAvérée');
    expect(averee).toContain('catalogue KEV · alerte du CERT-FR');
    expect(averee).not.toContain('Non avérée');
    expect(averee).not.toContain('sans exploitation avérée');
    // P1 par une machine en fin de support, sans source d'exploitation : jamais « Avérée ».
    const fds = fenetre({
      alertes: [
        alerte({
          exploitation: [],
          priorite: {
            niveau: 'P1',
            faits: [
              { fait: 'presence', presence: 'detectee' },
              { fait: 'gravite', gravite: 'critique' },
              { fait: 'fin_de_support' },
            ],
          },
        }),
      ],
    });
    const tFds = texte(fds);
    expect(tFds).toContain('ExploitationNon avérée');
    expect(tFds).toContain('P1 par une machine en fin de support');
    expect(tFds).not.toContain('sans exploitation avérée');
    expect(tFds).not.toContain('ExploitationAvérée');
    expect(tFds).not.toContain('catalogue KEV');
    expect(fds).toMatch(/<h2[^>]*>Faille P1 présente chez nous<\/h2>/i);
    // P1 par une machine interne vulnérable, sans source d'exploitation : même règle, autre motif.
    const interne = texte(
      fenetre({
        alertes: [
          alerte({
            exploitation: [],
            priorite: {
              niveau: 'P1',
              faits: [{ fait: 'presence', presence: 'detectee' }, { fait: 'machine_interne_vulnerable' }],
            },
          }),
        ],
      }),
    );
    expect(interne).toContain('ExploitationNon avérée');
    expect(interne).toContain('P1 par une machine interne vulnérable');
    expect(interne).not.toContain('sans exploitation avérée');
    expect(interne).not.toContain('ExploitationAvérée');
    expect(interne).not.toContain('Faille exploitée présente chez nous');
    // La présence reste celle des faits (présences avérées de l'alerte), indépendante de l'exploitation.
    expect(interne).toContain('Machines touchées14');
    // L'aide décrit les deux cas.
    const aide = HELP_ARTICLES.find((x) => x.id === 'vulnerabilites-alertes')!.steps.join(' ');
    expect(aide).toContain('« Non avérée » avec le motif de la priorité P1');
  });

  it('nombres hors des droits : signalés sans nombre ; exposition seule : actifs exposés', () => {
    expect(texte(fenetre({ alertes: [alerte({ machines: { lisibles: 2, horsLecture: true } })] }))).toContain(
      'Machines touchées2que vous pouvez lire, et d’autres hors de vos droits',
    );
    const expo = texte(
      fenetre({
        alertes: [
          alerte({
            presences: ['exposee'],
            machines: { lisibles: 0, horsLecture: false },
            actifs: { lisibles: 0, horsLecture: true },
          }),
        ],
      }),
    );
    expect(expo).toContain('Actifs exposés0que vous pouvez lire, et d’autres hors de vos droits');
  });

  it('boutons du rôle RSSI (décision du 18/11/2026) ; aucune fenêtre pour toute autre personne', () => {
    expect(boutons(fenetre())).toEqual(['Pris en compte', 'Plus tard', 'Ouvrir la fiche']);
    expect(texte(fenetre())).toContain('La prise en compte vaut pour tout le monde et elle est tracée');
    expect(texte(fenetre())).toContain('Seul le RSSI peut prendre en compte une alerte.');
    // Toute autre personne (droit de modifier compris : le serveur répond peutPrendreEnCompte = false). Décision du RSSI
    // du 10/12/2026 (« RSSI seul ») : elle ne voit plus la fenêtre, donc ni « Fermer pour cette session » ni « Pris en
    // compte » (auparavant : « Fermer pour cette session » et « Ouvrir la fiche »).
    const autre = fenetre({ peutPrendreEnCompte: false });
    expect(autre).toBe('');
    expect(boutons(autre)).toEqual([]);
    expect(autre).not.toMatch(/Fermer pour cette session/);
    expect(autre).not.toMatch(/Pris en compte/);
    expect(texte(autre)).not.toContain('droit de modifier');
    expect(texte(fenetre())).not.toContain('Fermer pour cette session');
  });

  it('RSSI seul (décision du RSSI du 10/12/2026) : la fenêtre s’ouvre pour le RSSI, jamais pour un autre lecteur', () => {
    const a1 = alerte();
    const a2 = alerte({ id: '00000000-0000-4000-8000-0000000000a2', cve: 'CVE-2026-90002' });
    const rssi = { alertes: [a1, a2], peutPrendreEnCompte: true };
    const lecteur = { alertes: [a1, a2], peutPrendreEnCompte: false };
    expect(alertesDeLaFenetre(rssi, true, new Set())).toEqual([a1, a2]);
    // « Plus tard » du RSSI : l'alerte écartée pour la session ne revient pas dans la fenêtre.
    expect(alertesDeLaFenetre(rssi, true, new Set([marqueAlerte(a1)]))).toEqual([a2]);
    // Lecteur non RSSI (droit de modifier ou d'administrer compris) : aucune alerte, la fenêtre reste fermée.
    expect(alertesDeLaFenetre(lecteur, true, new Set())).toEqual([]);
    // Sans droit de lire le module, ou avant la réponse du serveur : rien.
    expect(alertesDeLaFenetre(rssi, false, new Set())).toEqual([]);
    expect(alertesDeLaFenetre(undefined, true, new Set())).toEqual([]);
    // Rendu : la fenêtre du RSSI est un alertdialog ; celle d'un autre lecteur n'existe pas.
    expect(fenetre({ alertes: alertesDeLaFenetre(rssi, true, new Set()) })).toMatch(/role="alertdialog"/i);
    expect(fenetre({ alertes: alertesDeLaFenetre(lecteur, true, new Set()), peutPrendreEnCompte: false })).toBe('');
  });

  it('entrée sans déplacement (décision du RSSI du 10/12/2026) : seule l’opacité est animée, coupée par le mouvement réduit', () => {
    const css = readFileSync(path.resolve(ICI, '../../../packages/ui/src/neon-surface.css'), 'utf8');
    const entree = /@keyframes ac-entree \{([\s\S]*?)\n\}/.exec(css)![1]!;
    expect(entree).toContain('opacity: 0');
    expect(entree).not.toMatch(/transform|scale|translate/);
    // La fenêtre (.ac-fenetre) n'a aucune autre animation que ce fondu ; le conteneur, un fondu aussi.
    expect(css.match(/\.ac-fenetre \{\s*animation: ([^;]+);/)![1]).toMatch(/^ac-entree /);
    expect(/@keyframes ac-fond \{([\s\S]*?)\n\}/.exec(css)![1]).not.toMatch(/transform|scale|translate/);
    // Mouvement réduit : plus aucune animation dans la fenêtre.
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{\s*\.alerte-critique,\s*\.alerte-critique \*,[^}]*animation: none !important;/,
    );
  });

  it('plusieurs alertes : une seule fenêtre, la plus récente en tête, les autres listées et le reste compté', () => {
    const html = fenetre({
      alertes: [
        alerte(),
        alerte({ id: '00000000-0000-4000-8000-0000000000a2', cve: 'CVE-2026-90002', titre: 'Second fictional flaw' }),
        alerte({ id: '00000000-0000-4000-8000-0000000000a3', cve: null, cle: 'constat:x', titre: 'Contrôle fictif' }),
      ],
      total: 7,
    });
    expect(html.match(/role="alertdialog"/gi)).toHaveLength(1);
    const t = texte(html);
    expect(t).toContain('7 alertes critiques en attente');
    expect(t).toContain('Autres alertes critiques en attente');
    expect(t).toContain('Second fictional flaw · CVE-2026-90002');
    expect(t).toContain('Contrôle fictif · Constat de Tenable sans CVE');
    expect(t).toContain('et 4 autres, dans l’onglet « Alertes »');
    expect(t.indexOf('Fictional Product Remote Code Execution')).toBeLessThan(t.indexOf('Second fictional flaw'));
  });

  it('erreur affichée dans la fenêtre ; aucune alerte : rien', () => {
    expect(fenetre({ erreur: 'L’alerte a changé.' })).toMatch(
      /<p class="ac-erreur" role="alert">L’alerte a changé\.<\/p>/i,
    );
    expect(fenetre({ alertes: [] })).toBe('');
  });

  it('CSP : aucun attribut style ni script en ligne', () => {
    const html = fenetre({ alertes: [alerte(), alerte({ id: 'b' })], total: 2 });
    // Les composants Mantine posent leurs variables par le DOM (CSSOM, admis par l'ADR 0006) ; le rendu serveur les écrit en
    // attribut. Le balisage propre à la fenêtre (classes ac-*) n'en porte aucun.
    const propres = html.match(/<[^>]*class="(?:alerte-critique|ac-)[^"]*"[^>]*>/gi) ?? [];
    expect(propres.length).toBeGreaterThan(8);
    expect(propres.filter((b) => /\sstyle=/i.test(b))).toEqual([]);
    expect(html).not.toMatch(/<script/i);
  });
});

describe('onglet « Alertes »', () => {
  it('liste : en-têtes, niveau, faille, priorité, présence, état et suivi ; aucune alerte : message', () => {
    const html = rendre(
      createElement(AlertesTable, {
        alertes: [
          alerte(),
          alerte({
            id: 'c',
            niveau: 'simple',
            etat: 'close',
            cloture: { le: '2026-11-16T08:00:00.000Z', motif: 'traitee' },
            priseEnCompte: { par: 'Personne fictive', le: '2026-11-15T07:00:00.000Z' },
          }),
        ],
        onOuvrir: rien,
      }),
    );
    expect([...html.matchAll(/<th[^>]*>([^<]*)<\/th>/gi)].map((m) => m[1])).toEqual([
      'Niveau',
      'Faille',
      'Priorité',
      'Présence',
      'État',
    ]);
    const t = texte(html);
    expect(t).toContain('Alerte critique');
    expect(t).toContain('Prise en compte par Personne fictive');
    expect(t).toContain('Faille traitée (corrigée, risque accepté ou non concernée)');
    expect(t).toContain('Alerte close : plus rien n’est compté.');
    expect(texte(rendre(createElement(AlertesTable, { alertes: [], onOuvrir: rien })))).toContain(
      'Aucune alerte ne correspond.',
    );
  });

  it('fiche : « Pris en compte » seulement pour le RSSI et sur une alerte ouverte', () => {
    const avec = rendre(
      createElement(FicheAlerte, { a: alerte(), peutPrendreEnCompte: true, onPrendreEnCompte: rien }),
    );
    expect(boutons(avec)).toEqual(['Pris en compte']);
    expect(texte(avec)).toContain('Seul le RSSI peut prendre en compte une alerte.');
    const sans = rendre(
      createElement(FicheAlerte, { a: alerte(), peutPrendreEnCompte: false, onPrendreEnCompte: rien }),
    );
    expect(boutons(sans)).toEqual([]);
    expect(texte(sans)).toContain('Seul le RSSI peut prendre en compte une alerte.');
    expect(texte(sans)).not.toContain('droit de modifier');
    const prise = rendre(
      createElement(FicheAlerte, {
        a: alerte({
          etat: 'prise_en_compte',
          priseEnCompte: { par: 'Personne fictive', le: '2026-11-15T07:00:00.000Z' },
        }),
        peutPrendreEnCompte: true,
        onPrendreEnCompte: rien,
      }),
    );
    expect(boutons(prise)).toEqual([]);
  });

  it('rappel de l’en-tête du module', () => {
    expect(rendre(createElement(RappelAlertesCritiquesVue, { enCours: 0 }))).toBe('');
    const html = rendre(createElement(RappelAlertesCritiquesVue, { enCours: 2 }));
    expect(html).toMatch(/role="status"/i);
    expect(texte(html)).toContain('2 alertes critiques en cours');
    expect(html).toContain('href="/vulnerabilites/alertes"');
  });

  it('résumés : présence en nombres lisibles, suivi', () => {
    expect(resumePresence(alerte({ produits: 2 }))).toEqual([
      'Machines touchées : 14',
      'Produits surveillés rattachés : 2',
    ]);
    expect(resumePresence(alerte({ machines: { lisibles: 0, horsLecture: false } }))).toEqual([
      'Aucune machine ni aucun actif que vous puissiez lire.',
    ]);
    expect(resumeSuiviAlerte(alerte())).toHaveLength(1);
  });

  it('adresses de l’API et lien de la fiche', () => {
    expect(urlAlertes({ etat: 'actives', niveau: '' })).toBe('/api/vulnerabilites/alertes');
    expect(urlAlertes({ etat: 'close', niveau: 'critique' }, 2)).toBe(
      '/api/vulnerabilites/alertes?etat=close&niveau=critique&page=2',
    );
    expect(urlFenetre()).toBe('/api/vulnerabilites/alertes/fenetre');
    expect(urlPriseEnCompte('a b')).toBe('/api/vulnerabilites/alertes/a%20b/prise-en-compte');
    expect(lienFicheAlerte('x')).toBe('/vulnerabilites/alertes?alerte=x');
  });

  it('filtres repris de l’adresse (lien du résumé des notifications) ; valeur inconnue ignorée', () => {
    expect(filtresDepuisAdresse(new URLSearchParams('niveau=simple&etat=ouverte'))).toEqual({
      etat: 'ouverte',
      niveau: 'simple',
    });
    expect(filtresDepuisAdresse(new URLSearchParams('alerte=x'))).toEqual({ etat: null, niveau: null });
    expect(filtresDepuisAdresse(new URLSearchParams('niveau=P1&etat=inconnu'))).toEqual({ etat: null, niveau: null });
  });
});

describe('mise à l’écart pour la session', () => {
  const memoire = () => {
    const m = new Map<string, string>();
    return {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
      removeItem: (k: string) => void m.delete(k),
      key: (i: number) => [...m.keys()][i] ?? null,
      get length() {
        return m.size;
      },
    };
  };
  it('par compte et par passage au niveau critique ; effacée à la fermeture de la session', () => {
    const s = memoire();
    const m = marqueAlerte(alerte());
    ecarter('u1', [m], s);
    expect(ecartees('u1', s).has(m)).toBe(true);
    expect(ecartees('u2', s).size).toBe(0);
    // Une montée ultérieure (nouvelle date critique) remontre la fenêtre.
    expect(ecartees('u1', s).has(marqueAlerte(alerte({ critiqueLe: '2026-11-16T00:00:00.000Z' })))).toBe(false);
    s.setItem('autre-cle', 'x');
    oublierEcartees(s);
    expect(ecartees('u1', s).size).toBe(0);
    expect(s.getItem('autre-cle')).toBe('x');
    // Valeur illisible : rien n'est écarté.
    s.setItem('suivi-alertes-critiques-ecartees:u3', '{');
    expect(ecartees('u3', s).size).toBe(0);
  });
});

describe('aide et menu', () => {
  it('article d’aide et onglet du module', () => {
    const a = HELP_ARTICLES.find((x) => x.id === 'vulnerabilites-alertes')!;
    expect(a.link).toBe('/vulnerabilites/alertes');
    const t = a.steps.join(' ');
    for (const mot of [
      'Pris en compte',
      'Plus tard',
      // Décision du RSSI du 10/12/2026 (« RSSI seul », « Rouge = critique seul ») : la fenêtre n'est plus montrée qu'au
      // RSSI ; les autres lecteurs ont la pastille rouge du menu (auparavant : « Fermer pour cette session »).
      'au RSSI, la personne qui tient le rôle « RSSI » de la plateforme',
      'ne voient pas cette fenêtre',
      'pastille rouge sur l’entrée « Vulnérabilités » du menu',
      'les autres compteurs (indicateurs non atteints, échéances dépassées, risques sans décision) sont gris',
      'Échap',
      'P2',
      'courriel',
      'Seul le RSSI peut prendre en compte une alerte',
      'exposée directement sur Internet',
      'exploitable',
      'une seule notification de résumé',
    ])
      expect(t).toContain(mot);
    expect(t).not.toContain('Fermer pour cette session');
    expect(t).not.toContain('vingt au plus');
    expect(t).not.toContain('seuil à confirmer');
    const pages = FAMILLES.flatMap((f) => f.destinations).find((d) => d.id === 'vulnerabilites')!.rubriques;
    expect(pages.map((p) => p.to)).toContain('/vulnerabilites/alertes');
  });
});

describe('fenêtre d’alerte critique : motif court sous « Non avérée » (décision du RSSI du 06/12/2026)', () => {
  it('ne répète pas « sans exploitation avérée » et nomme la priorité quand aucun fait ne l’explique', () => {
    const sans = (faits: { fait: string }[]) =>
      ({ exploitation: [], priorite: { niveau: 'P1', faits } }) as unknown as AlerteVulnerabiliteDto;
    expect(motifCourt(sans([{ fait: 'fin_de_support' }]))).toBe('P1 par une machine en fin de support');
    expect(motifCourt(sans([{ fait: 'machine_interne_vulnerable' }]))).toBe('P1 par une machine interne vulnérable');
    expect(motifCourt(sans([]))).toBe('Priorité P1');
  });
});
