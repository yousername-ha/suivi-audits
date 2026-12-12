/* Tuile chiffrée commune (décision du RSSI du 08/12/2026, « Libellé, chiffre, précision ») : sur chaque écran migré, le
   libellé précède le chiffre dans le rendu (« / total » compris), puis vient la précision. Tuiles pleines (Documents,
   Liens, Tâches récurrentes, Fournisseurs, Veille réglementaire, contexte en bref), tuiles des Vulnérabilités, chiffres
   de la synthèse du Pilotage (l'écran mural garde son ordre, autre lot), cartes de chiffres (incidents, plans annuels,
   parties intéressées, fournisseurs du périmètre) et rangée compacte de la simulation d'import. Rendu statique, données
   fictives, sans réseau (cache de requêtes prérempli). */
import { texteRendu } from './rendu-statique';
import { MantineProvider } from '@mantine/core';
import type { MeOut, Synthese, SyntheseVeilleReglementaireDto } from '@suivi/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { CartesPilotage, SyntheseCartes } from '../src/components/Synthese';
import { ImportsVerre, type ImportsVerreProps } from '../src/grc/ImportsVerre';
import { TuilesRecurrences } from '../src/grc/TuilesRecurrences';
import { Chiffres } from '../src/historique/graphiques';
import { TuilesDocumentsVerre } from '../src/pages/DocumentsVerre';
import { TuilesLiensVerre } from '../src/pages/LiensVerre';
import { ContexteEnBref } from '../src/pilotage/ContexteEnBref';
import { FournisseursPerimetre } from '../src/pilotage/FournisseursPerimetre';
import { FournisseursStudio, type FournisseursStudioProps } from '../src/pilotage/FournisseursStudio';
import { SynthesePartiesBandeau } from '../src/pilotage/Pestel';
import { PlansSmsi } from '../src/pilotage/Plans';
import { ME_KEY, SessionProvider } from '../src/session';
import { TuilesVeilleVerre } from '../src/veille-reglementaire/VeilleVerre';
import { BilanPerimetre } from '../src/vulnerabilites/Perimetres';
import { Tuiles } from '../src/vulnerabilites/VueEnsemble';

const SOCLE = '00000000-0000-4000-8000-000000000001';
const decode = (h: string) =>
  h
    .replace(/&#x27;/g, '’')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"');

/** Rendu sous la CSP (aucune balise <style>), avec routeur et cache de requêtes ; `prepare` remplit le cache. */
function rendre(n: ReactNode, prepare?: (qc: QueryClient) => void) {
  const qc = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
  qc.setQueryData(ME_KEY, {
    stage: 'ok',
    permissions: ['pilotage:lire'],
    preferences: null,
    appearance: { theme: 'sombre', densite: 'normale', style: 'sage', fenetres: 'sobres' },
  } as unknown as MeOut);
  prepare?.(qc);
  return decode(
    renderToStaticMarkup(
      createElement(
        QueryClientProvider,
        { client: qc },
        createElement(
          MantineProvider,
          { withCssVariables: false, withGlobalClasses: false },
          createElement(
            MemoryRouter,
            null,
            createElement(SessionProvider, { fallback: 'Session absente', children: n }),
          ),
        ),
      ),
    ),
  );
}

/** Vrai si chaque morceau (texte ou motif) apparaît, et après le précédent. */
function dansLOrdre(h: string, morceaux: (string | RegExp)[]) {
  let depuis = 0;
  for (const m of morceaux) {
    const reste = h.slice(depuis);
    const r = typeof m === 'string' ? { index: reste.indexOf(m), long: m.length } : null;
    const t = typeof m === 'string' ? null : m.exec(reste);
    const i = r ? r.index : (t?.index ?? -1);
    if (i < 0) return false;
    depuis += i + (r ? r.long : t![0].length);
  }
  return true;
}
/** Tuiles chiffrées communes du rendu : libellé, chiffre, total et précision lus dans l'ordre du balisage (le chiffre peut
    porter un repère d'écran : un span de plus). */
const TUILE = new RegExp(
  [
    'class="ris-tuile__titre">(.*?)</(?:h\\d|span)>',
    '<(?:p|span) class="ris-tuile__valeur chiffres"><span class="ris-tuile__nombre">((?:<span[^>]*>)?[^<]*(?:</span>)?)</span>',
    '(?:<span class="ris-tuile__sur"> / ([^<]*)</span>)?</(?:p|span)>',
    '(?:<(?:p|span) class="ris-tuile__detail">([^<]*)</(?:p|span)>)?',
  ].join(''),
  'g',
);
const tuilesCommunes = (h: string) =>
  [...h.matchAll(TUILE)].map((m) => ({
    titre: texteRendu(m[1]!),
    valeur: texteRendu(m[2]!),
    sur: m[3],
    detail: m[4],
  }));
/** Texte d'un élément Mantine (la classe d'écran se mêle aux classes de Mantine) : motif « classe … >texte< ». */
const texteDe = (classe: string, texte: string) =>
  new RegExp(`class="[^"]*\\b${classe}\\b[^"]*"[^>]*>${texte.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}<`);

describe('tuiles pleines : libellé, chiffre (« / total »), précision', () => {
  it('Documents : quatre tuiles titrées h2, « Rattachés 2 / 5 », précision sous le chiffre', () => {
    const h = rendre(
      <TuilesDocumentsVerre t={{ total: 5, types: 3, categories: 2, rattaches: 2, aRevoir: 2, confidentiels: 1 }} />,
    );
    expect(tuilesCommunes(h)).toEqual([
      { titre: 'Documents', valeur: '5', sur: undefined, detail: '3 types, 2 catégories' },
      { titre: 'Rattachés', valeur: '2', sur: '5', detail: 'ayant au moins un rattachement' },
      { titre: 'À revoir', valeur: '2', sur: undefined, detail: 'non modifiés depuis plus d’un an' },
      { titre: 'Confidentiels', valeur: '1', sur: undefined, detail: 'classification « Confidentiel »' },
    ]);
    expect(h.match(/<h2 class="ris-tuile__titre">/g)).toHaveLength(4);
    expect(h).toContain('<li class="ris-tuile docv-tuile" data-tuile="rattaches">');
  });

  it('Liens : mêmes tuiles, même ordre', () => {
    const h = rendre(
      <TuilesLiensVerre t={{ total: 6, genres: ['web', 'partage'], rattaches: 5, partages: 2, web: 3 }} />,
    );
    const t = tuilesCommunes(h);
    expect(t.map((x) => [x.titre, x.valeur, x.sur])).toEqual([
      ['Liens', '6', undefined],
      ['Rattachés', '5', '6'],
      ['Partages réseau', '2', undefined],
      ['Sites web', '3', undefined],
    ]);
    expect(t.every((x) => x.detail)).toBe(true);
  });

  it('Tâches récurrentes : libellé, chiffre puis précision ; teinte d’état du dessin', () => {
    const h = rendre(
      <TuilesRecurrences
        tuiles={[
          { cle: 'series', titre: 'Séries actives', valeur: '4', detail: 'dont 2 mensuelles', ton: 'neutre' },
          { cle: 'attendus', titre: 'Résultat attendu', valeur: '3', detail: 'occurrences échues', ton: 'orange' },
          { cle: 'retard', titre: 'En retard', valeur: '1', detail: 'Série fictive · 01/12/2026', ton: 'rouge' },
          { cle: 'tenue', titre: 'Tenue des échéances', valeur: '67 %', detail: '2 OK sur 3 résultats', ton: 'vert' },
        ]}
      />,
    );
    expect(tuilesCommunes(h).map((x) => [x.titre, x.valeur, x.detail])).toEqual([
      ['Séries actives', '4', 'dont 2 mensuelles'],
      ['Résultat attendu', '3', 'occurrences échues'],
      ['En retard', '1', 'Série fictive · 01/12/2026'],
      ['Tenue des échéances', '67 %', '2 OK sur 3 résultats'],
    ]);
    expect([...h.matchAll(/data-ton="([^"]+)" data-tuile="([^"]+)"/g)].map((m) => [m[2], m[1]])).toEqual([
      ['attendus', 'seuil'],
      ['retard', 'danger'],
      ['tenue', 'succes'],
    ]);
  });

  it('Fournisseurs : libellé, chiffre (« oui / services SaaS » en Verre), précision, icône à droite', () => {
    const props: FournisseursStudioProps = {
      tous: [],
      affiches: [],
      chargement: false,
      disponible: true,
      modifier: false,
      recherche: '',
      filtre: 'all',
      type: 'all',
      situations: [{ value: 'all', label: 'Tous' }],
      mfa: { oui: 11, saas: 14, pct: 79 },
      sso: { oui: 8, saas: 14, pct: 57 },
      onRecherche: () => undefined,
      onFiltre: () => undefined,
      onType: () => undefined,
      onCreer: () => undefined,
      onFiche: () => undefined,
      onEvaluer: () => undefined,
      onHistorique: () => undefined,
      onPerimetres: () => undefined,
      cellule: (f, champ) => f[champ],
    };
    const verre = tuilesCommunes(rendre(<FournisseursStudio {...props} verre />));
    expect(verre.map((x) => [x.titre, x.valeur, x.sur, x.detail])).toEqual([
      ['Répertoire', '0', undefined, 'fournisseurs dans l’organisation'],
      ['Services SaaS', '14', undefined, 'services déclarés'],
      ['SaaS avec MFA', '11', '14', '3 sans MFA confirmée'],
      ['SaaS avec SSO', '8', '14', '6 sans SSO confirmé'],
    ]);
    const sage = rendre(<FournisseursStudio {...props} />);
    expect(tuilesCommunes(sage).map((x) => [x.titre, x.valeur, x.sur])[2]).toEqual([
      'SaaS avec MFA',
      // critique Verre, constat F67 (11/12/2026) : avant « 79 % » (espace simple).
      '79\u202f%',
      undefined,
    ]);
    expect(dansLOrdre(sage, ['ris-tuile__detail">11 / 14 services SaaS', 'class="fs-icon"'])).toBe(true);
    expect(sage).toContain('class="ris-tuile fs-stat" data-tone="vert"');
  });

  it('Veille réglementaire : boutons de filtre, libellé puis chiffre, filtre actif enfoncé, aucun titre dans un bouton', () => {
    const s: SyntheseVeilleReglementaireDto = {
      aQualifier: 7,
      aSuivre: 12,
      impactant: 2,
      sansObjet: 31,
      parDomaine: {
        securite: { aQualifier: 5, aSuivre: 8, impactant: 2, sansObjet: 20 },
        donneesPersonnelles: { aQualifier: 2, aSuivre: 4, impactant: 0, sansObjet: 11 },
      },
      derniereCollecteLe: null,
      sourcesEnErreur: 0,
    };
    const h = rendre(<TuilesVeilleVerre s={s} statut="a-suivre" onStatut={() => undefined} />);
    expect(
      [...h.matchAll(/data-statut="([^"]+)" aria-pressed="(true|false)">.*?__titre">([^<]+)<.*?__nombre">(\d+)</g)].map(
        (m) => m.slice(1),
      ),
    ).toEqual([
      ['a-qualifier', 'false', 'À qualifier', '7'],
      ['a-suivre', 'true', 'À suivre', '12'],
      ['sans-objet', 'false', 'Sans objet', '31'],
      ['impactant', 'false', 'Impactant', '2'],
    ]);
    for (const bouton of h.match(/<button[\s\S]*?<\/button>/g)!) expect(bouton).not.toMatch(/<(h\d|p|div)[\s>]/);
  });

  it('Contexte en bref : trois liens, libellé puis chiffre puis précision (« … » et « Chargement… » à l’attente)', () => {
    const h = rendre(<ContexteEnBref smsi={SOCLE} />);
    const liens = [...h.matchAll(/<a class="ris-tuile ris-tuile--action contexte-bref__tuile" href="([^"]+)"/g)];
    expect(liens.map((m) => m[1])).toEqual(['/pilotage/parties', '/pilotage/swot', '/pilotage/pestel']);
    expect(tuilesCommunes(h).map((x) => [x.titre, x.valeur, x.detail])).toEqual([
      ['Parties intéressées', '…', 'Chargement…'],
      ['SWOT par processus', '…', 'Chargement…'],
      ['Enjeux PESTEL', '…', 'Chargement…'],
    ]);
  });
});

describe('tuiles des Vulnérabilités : libellé, chiffre, précision', () => {
  it('vue d’ensemble : la précision vient après le chiffre, la tuile double garde ses deux liens', () => {
    const h = rendre(
      <Tuiles
        tuiles={{
          exploiteesPresentes: 1,
          aTraiter: { p1: 1, p2: 6 },
          aConfirmer: { failles: 4, produits: 2 },
          corrigeesCeMois: 12,
          enDepassement: 3,
          exploiteesSansCorrectif: 1,
          exploiteesCorrectifNonRenseigne: 0,
          finDeSupport: {
            constats: 4,
            machines: { lisibles: 3, horsLecture: true },
            services: { lisibles: 1, horsLecture: false },
          },
        }}
      />,
    );
    for (const [libelle, chiffre, detail] of [
      ['Exploitées et présentes', '01', 'dont 1 sans correctif connu'],
      ['Produits à confirmer', '04', '4 failles, 2 produits'],
      ['En dépassement', '03', 'délai de correction dépassé'],
      ['Fin de support', '04', 'contrôles de Tenable'],
    ])
      expect(
        dansLOrdre(h, [
          `<span class="pc-etiquette">${libelle}</span>`,
          `<b>${chiffre}</b>`,
          `<small class="pc-tuile__detail">${detail}`,
        ]),
        libelle,
      ).toBe(true);
    expect(h).not.toMatch(/<span class="pc-etiquette">[^<]*<small/);
    expect(dansLOrdre(h, ['À traiter (P1 et P2)', 'aria-label="P1 : 1"', 'aria-label="P2 : 6"'])).toBe(true);
  });

  it('bilan d’un périmètre : libellé puis chiffre', () => {
    const h = rendre(
      <BilanPerimetre
        c={{
          id: '00000000-0000-4000-8000-0000000000d1',
          nom: 'Portail fictif',
          machines: 5,
          priorite: 'P1',
          failles: { critique: 6, elevee: 3, moyenne: 0, faible: 1 },
          machinesExploitationAveree: 2,
          machinesExploitables: 1,
          machinesSansRole: 0,
          actifsExposes: 2,
        }}
      />,
    );
    expect(dansLOrdre(h, ['>Machines du périmètre<', '>05<', '>Failles critiques<', '>06<'])).toBe(true);
  });
});

describe('chiffres de la synthèse et cartes de chiffres : libellé, chiffre, précision', () => {
  const synthese = {
    organisation: 'Organisation fictive',
    genereLe: '2026-12-08T08:00:00.000Z',
    prochainAudit: null,
    auditInterne: null,
    ecarts: { total: 9, ouverts: 4, enRetard: 1, aEcheance: 2, parStatut: {}, parType: {}, parSource: {} },
    echeances: [],
    plan: null,
    mesures: null,
    conformite: null,
    ecartsOuverts: null,
    indicateurs: null,
    plans: null,
    actions: { total: 10, ouvertes: 7, enRetard: 2, terminees: 3 },
    recurrences: { series: 5, occurrencesOuvertes: 4, occurrencesEnRetard: 1 },
    risques: { total: 12, sansDecision: 3, revueEchue: 0 },
    continuite: { plans: 2 },
    incidents: { total: 6, ouverts: 1, securiteOuverts: 0 },
    pilotage: null,
  } as Synthese;

  it('synthèse du Pilotage : libellé puis chiffre', () => {
    const h = rendre(<CartesPilotage s={synthese} />);
    for (const [libelle, chiffre] of [
      ['actions ouvertes', '7'],
      ['actions en retard', '2'],
      ['séries actives', '5'],
      ['risques', '12'],
      ['incidents ouverts', '1'],
    ] as const)
      expect(
        dansLOrdre(h, [texteDe('chiffre-cle__libelle', libelle), texteDe('chiffre-cle__valeur', chiffre)]),
        libelle,
      ).toBe(true);
    expect(h).toContain('data-ordre="libelle-chiffre"');
  });

  it('écran mural (autre lot) : ordre inchangé, chiffre puis libellé', () => {
    for (const vue of ['synthese', 'ecarts'] as const) {
      const h = rendre(<SyntheseCartes s={synthese} vue={vue} />);
      expect(dansLOrdre(h, [texteDe('chiffre-cle__valeur', '4'), texteDe('chiffre-cle__libelle', 'ouverts')])).toBe(
        true,
      );
      // Cartes partagées avec la synthèse du Pilotage (actions, risques) : ordre du mur gardé.
      expect(
        dansLOrdre(h, [texteDe('chiffre-cle__valeur', '7'), texteDe('chiffre-cle__libelle', 'actions ouvertes')]),
        vue,
      ).toBe(true);
      expect(h).not.toContain('data-ordre=');
    }
  });

  it('bandeau des incidents, de la crise et des évaluations : libellé, chiffre, précision', () => {
    const h = rendre(
      <Chiffres
        items={[
          { valeur: 3, libelle: 'ouverts' },
          { valeur: '4/6', libelle: 'points évalués', detail: '1 non conforme(s) · 1 partiel(s)' },
        ]}
      />,
    );
    expect(
      dansLOrdre(h, [
        texteDe('carte-chiffre__libelle', 'ouverts'),
        texteDe('carte-chiffre__valeur', '3'),
        texteDe('carte-chiffre__libelle', 'points évalués'),
        texteDe('carte-chiffre__valeur', '4/6'),
        texteDe('carte-chiffre__detail', '1 non conforme(s) · 1 partiel(s)'),
      ]),
    ).toBe(true);
  });

  it('plans annuels (calendrier et plan) : libellé puis chiffre', () => {
    const donnees = { version: 1, plans: [], recurrences: [], annees: [], indicateurs: [], mesures: [] };
    const prepare = (qc: QueryClient) => qc.setQueryData(['plans', SOCLE], donnees);
    const calendrier = rendre(<PlansSmsi vue="calendrier" smsi={SOCLE} />, prepare);
    for (const libelle of ['actions planifiées', 'réalisées', 'en retard', 'à venir'])
      expect(
        dansLOrdre(calendrier, [texteDe('carte-chiffre__libelle', libelle), texteDe('carte-chiffre__valeur', '0')]),
        libelle,
      ).toBe(true);
    const plan = rendre(<PlansSmsi vue="formation" smsi={SOCLE} />, prepare);
    expect(
      dansLOrdre(plan, [
        // critique Verre, constat F36 (11/12/2026) : accordé au nombre (0) ; avant « réalisé(s) en … ».
        texteDe('carte-chiffre__libelle', `réalisé en ${new Date().getFullYear()}`),
        texteDe('carte-chiffre__valeur', '0/0'),
      ]),
    ).toBe(true);
    expect(
      dansLOrdre(plan, [texteDe('carte-chiffre__libelle', 'au total'), texteDe('carte-chiffre__valeur', '0')]),
    ).toBe(true);
  });

  it('parties intéressées et fournisseurs du périmètre : libellé puis chiffre', () => {
    const parties = rendre(<SynthesePartiesBandeau smsi={SOCLE} />, (qc) =>
      qc.setQueryData(['grc', SOCLE, 'legacy-parties'], { interested: [] }),
    );
    expect(
      dansLOrdre(parties, [
        texteDe('carte-chiffre__libelle', 'parties intéressées'),
        texteDe('carte-chiffre__valeur', '0'),
      ]),
    ).toBe(true);
    const fournisseurs = rendre(<FournisseursPerimetre smsi={SOCLE} />, (qc) =>
      qc.setQueryData(['grc', SOCLE, 'suppliers'], {
        suppliers: [],
        summary: { attached: 3, evaluated: 2, notEvaluated: 1, toReview: 0 },
      }),
    );
    for (const [libelle, chiffre] of [
      ['Rattachés', '3'],
      ['Évalués', '2'],
      ['Non évalués', '1'],
      ['À réévaluer', '0'],
    ] as const)
      expect(
        dansLOrdre(fournisseurs, [
          texteDe('carte-chiffre__libelle', libelle),
          texteDe('carte-chiffre__valeur', chiffre),
        ]),
        libelle,
      ).toBe(true);
  });

  it('simulation d’un import : rangée compacte, libellé au-dessus de chaque chiffre', () => {
    const rien = () => undefined;
    const props: ImportsVerreProps = {
      peutImporter: true,
      peutExporter: true,
      peutExporterReferentiel: true,
      erreur: null,
      fichier: null,
      texte: '{}',
      onTexte: rien,
      onFichier: rien,
      simulation: {
        previewId: 'f'.repeat(64),
        canImport: true,
        duplicate: false,
        requirements: 42,
        domains: 4,
        warning: null,
        definition: { name: 'Référentiel fictif', identifier: 'fictif-2026' },
      },
      simuleA: null,
      erreurSimulation: null,
      onSimuler: rien,
      onAppliquer: rien,
      confirmation: false,
      onConfirmer: rien,
      referentiels: [{ value: 'r1', label: 'Référentiel fictif' }],
      referentiel: null,
      onReferentiel: rien,
      onExporter: rien,
      onRapport: rien,
      onRapportJson: rien,
      onExempleJson: rien,
      onGabarit: rien,
      onGuide: rien,
    };
    const h = rendre(<ImportsVerre {...props} />);
    expect(
      dansLOrdre(h, [
        '<dl class="rangee-chiffres impv-chiffres">',
        '<dt class="rangee-chiffres__libelle">Domaines</dt><dd class="rangee-chiffres__valeur chiffres">4</dd>',
        'data-ton="succes"><dt class="rangee-chiffres__libelle">Exigences</dt><dd class="rangee-chiffres__valeur chiffres">42</dd>',
      ]),
    ).toBe(true);
  });
});
