/* Fournisseurs en style « Verre » (dessins validés par le RSSI le 27/11/2026) : liste compacte qui se déplie (une seule
   ligne dépliée à la fois, aria-expanded), accès au format « SSO ✓ · MFA ✕ » avec un texte accessible, résumés calculés
   sur les seuls champs rendus par l'API (évaluation, certificats, contrôles), en-tête et pied de la fiche. Données
   fictives, rendu statique sans réseau ni base. */
import { texteRendu } from './rendu-statique';
import { MantineProvider } from '@mantine/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { readFileSync } from 'node:fs';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  FournisseursStudio,
  RUBRIQUES_VOISINES,
  type FournisseursStudioProps,
} from '../src/pilotage/FournisseursStudio';
import {
  AccesFournisseur,
  ListeFournisseursVerre,
  type ListeFournisseursVerreProps,
} from '../src/pilotage/FournisseursVerre';
import type { Fournisseur } from '../src/pilotage/fournisseurs-types';
import {
  basculerDepli,
  colonnesOccupees,
  echeanceCertificat,
  etatEvaluation,
  finDeRangee,
  indicateursFournisseurs,
  initiales,
  ligneControle,
  ligneEvaluee,
  ligneModificationRaci,
  moisAnnee,
  pistesDeGrille,
  pucesFiche,
  signeAcces,
  teinteInitiales,
} from '../src/pilotage/fournisseurs-verre';

const html = (n: ReactNode) =>
  renderToStaticMarkup(
    createElement(QueryClientProvider, { client: new QueryClient() }, createElement(MantineProvider, null, n)),
  );
/** Texte lu : balises retirées, entités décodées, blancs réduits. */
const texte = (h: string) =>
  texteRendu(h)
    .replace(/&#x27;/g, '’')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ');

const fournisseur = (p: Partial<Fournisseur> = {}): Fournisseur => ({
  id: 'SUP-001',
  name: 'Éditeur fictif',
  saas: true,
  rattachement: 'Direction fictive',
  contact: 'contact@exemple.invalid',
  notes: '',
  sso: 'Oui',
  bastion: 'En cours',
  mfa: 'Non',
  critical: 'Oui',
  hds: 'N/A',
  certs: [],
  controls: [],
  certificateState: ['', ''] as unknown as Fournisseur['certificateState'],
  controlSummary: { enRetard: 0, aRealiser: 0, nonConformes: 0, total: 0, prochain: null },
  current: null,
  toReview: false,
  scopes: [],
  criteria: [],
  ...p,
});
const evaluation = (p: Partial<NonNullable<Fournisseur['current']>> = {}): Fournisseur['current'] => ({
  id: 'e1',
  evaluatedAt: '2026-10-03',
  evaluator: 'Personne fictive',
  nextReviewAt: null,
  items: 3,
  meets: 3,
  notMeets: 0,
  notAssessed: 0,
  ...p,
});

describe('une seule ligne dépliée à la fois', () => {
  it('cliquer une ligne la déplie, cliquer une autre la remplace, recliquer la replie', () => {
    expect(basculerDepli(null, 'a')).toBe('a');
    expect(basculerDepli('a', 'b')).toBe('b');
    expect(basculerDepli('b', 'b')).toBeNull();
  });
});

describe('détail sous la rangée entière de la carte ouverte (demande du RSSI du 12/12/2026)', () => {
  it('cinq colonnes : la 1re ou la 4e carte ouvrent le détail après la 5e ; la 7e après la 10e, ou la dernière', () => {
    expect(finDeRangee(0, 12, 5)).toBe(4);
    expect(finDeRangee(3, 12, 5)).toBe(4);
    expect(finDeRangee(4, 12, 5)).toBe(4);
    expect(finDeRangee(6, 12, 5)).toBe(9);
    expect(finDeRangee(11, 12, 5)).toBe(11);
    expect(finDeRangee(10, 12, 5)).toBe(11);
  });
  it('le nombre de colonnes change (redimensionnement) : la fin de rangée suit', () => {
    expect(finDeRangee(3, 12, 3)).toBe(5);
    expect(finDeRangee(3, 12, 2)).toBe(3);
    expect(finDeRangee(2, 12, 2)).toBe(3);
    expect(finDeRangee(3, 12, 1)).toBe(3);
  });
  it('colonnes inconnues ou rang hors liste : juste après la carte ouverte', () => {
    expect(finDeRangee(2, 5, 0)).toBe(2);
    expect(finDeRangee(-1, 5, 5)).toBe(-1);
    expect(finDeRangee(7, 5, 5)).toBe(7);
  });
  it('pistes lues dans la valeur calculée de la grille ; pistes repliées comptées, détail limité aux cartes', () => {
    expect(pistesDeGrille('304px 304px 304px 0px 0px')).toBe(5);
    expect(pistesDeGrille('287.5px 287.5px')).toBe(2);
    expect(pistesDeGrille('repeat(auto-fit, minmax(17rem, 19rem))')).toBe(0);
    expect(pistesDeGrille('')).toBe(0);
    expect(pistesDeGrille('none')).toBe(0);
    expect(colonnesOccupees(5, 2)).toBe(2);
    expect(colonnesOccupees(5, 12)).toBe(5);
    expect(colonnesOccupees(0, 3)).toBe(0);
    // Deux cartes sur une grille de cinq pistes : le détail suit la seule rangée, sur deux colonnes.
    expect(finDeRangee(0, 2, colonnesOccupees(5, 2))).toBe(1);
  });
});

describe('format des accès « SSO ✓ · MFA ✕ » (choix du RSSI)', () => {
  it('coche verte, croix rose, tiret sans objet ; en cours et non renseigné gardent un texte', () => {
    expect(signeAcces('Oui')).toEqual({ signe: '✓', texte: 'oui', ton: 'good' });
    expect(signeAcces('Non')).toEqual({ signe: '✕', texte: 'non', ton: 'bad' });
    expect(signeAcces('N/A')).toEqual({ signe: '—', texte: 'sans objet', ton: 'neutral' });
    expect(signeAcces('En cours')).toEqual({ signe: '…', texte: 'en cours', ton: 'warn' });
    // Non renseigné : « SSO — » (demande du RSSI du 12/12/2026), dit « non renseigné » aux lecteurs d'écran.
    expect(signeAcces('')).toEqual({ signe: '—', texte: 'non renseigné', ton: 'neutral' });
  });
  it('le signe est décoratif, la valeur est dite en toutes lettres', () => {
    // Rendu seul, hors du fournisseur de thème (qui ajoute ses propres règles de style au balisage).
    const h = renderToStaticMarkup(
      <AccesFournisseur
        champs={[
          ['SSO', 'Oui'],
          ['MFA', 'Non'],
          ['HDS', 'N/A'],
        ]}
      />,
    );
    expect(h).toContain('<span aria-hidden="true">✓</span><span class="fs-visually-hidden">oui</span>');
    expect(h).toContain('<span aria-hidden="true">✕</span><span class="fs-visually-hidden">non</span>');
    expect(h).toContain('<span class="fs-visually-hidden">sans objet</span>');
    expect(texte(h)).toBe('SSO ✓oui · MFA ✕non · HDS —sans objet');
  });
});

describe('résumés de la ligne et du détail', () => {
  it('initiales et teinte stables de la pastille', () => {
    expect(initiales('Éditeur fictif')).toBe('ÉF');
    expect(initiales('Prestataire de maintenance fictif')).toBe('PM');
    expect(initiales('X')).toBe('X');
    expect(teinteInitiales('SUP-001')).toBe(teinteInitiales('SUP-001'));
    for (const id of ['SUP-001', 'SUP-002', 'a', 'zz']) expect(teinteInitiales(id)).toBeGreaterThanOrEqual(0);
  });
  it('évaluation courante : décomptes oui / non / non évalué, aucune note', () => {
    expect(etatEvaluation({ current: null, toReview: false })).toEqual({ libelle: 'Non évalué', ton: 'neutral' });
    expect(etatEvaluation({ current: evaluation(), toReview: true }).libelle).toBe('À réévaluer');
    expect(etatEvaluation({ current: evaluation({ meets: 1, notMeets: 2 }), toReview: false })).toEqual({
      libelle: '2 critères non satisfaits',
      ton: 'bad',
    });
    expect(etatEvaluation({ current: evaluation({ meets: 2, notAssessed: 1 }), toReview: false }).libelle).toBe(
      'À compléter',
    );
    expect(etatEvaluation({ current: evaluation(), toReview: false })).toEqual({
      libelle: 'Critères satisfaits',
      ton: 'good',
    });
    expect(moisAnnee('2027-02-15')).toBe('02/2027');
    expect(moisAnnee(null)).toBe('–');
  });
  it('certificat : même seuil de 90 jours que le serveur', () => {
    const jour = '2026-11-27';
    expect(echeanceCertificat({ validUntil: '2026-11-01' }, jour)).toEqual({
      ton: 'bad',
      alerte: 'Expiré : demander le certificat renouvelé.',
    });
    expect(echeanceCertificat({ validUntil: '2027-01-15' }, jour)).toEqual({
      ton: 'warn',
      alerte: 'Expire dans 7 semaines : demander le renouvellement.',
    });
    expect(echeanceCertificat({ validUntil: '2026-12-02' }, jour).alerte).toBe(
      'Expire dans 5 jours : demander le renouvellement.',
    );
    expect(echeanceCertificat({ validUntil: '2027-06-30' }, jour)).toEqual({ ton: 'good', alerte: null });
    expect(echeanceCertificat({}, jour).alerte).toBe('Date de validité à saisir.');
  });
  it('contrôle périodique : état de l’outil de suivi, sinon résultat ou prochaine échéance', () => {
    const jour = '2026-11-27';
    expect(ligneControle({ t: 'Revue fictive', freq: 12 }, jour)).toEqual({
      intitule: 'Revue fictive · 12 mois',
      etat: 'À réaliser',
      ton: 'warn',
    });
    expect(ligneControle({ t: 'Revue fictive', freq: 6, last: '2026-01-10' }, jour).etat).toBe('En retard');
    expect(ligneControle({ t: 'Revue fictive', freq: 12, last: '2026-06-01', result: 'Non conforme' }, jour)).toEqual({
      intitule: 'Revue fictive · 12 mois',
      etat: 'Non conforme',
      ton: 'bad',
    });
    expect(ligneControle({ t: 'Revue fictive', freq: 12, last: '2026-06-01', result: 'Conforme' }, jour).etat).toBe(
      'Conforme',
    );
    expect(ligneControle({ t: 'Revue fictive', freq: 24, last: '2025-12-01' }, jour)).toEqual({
      intitule: 'Revue fictive · 24 mois',
      etat: 'prévu en 12/2027',
      ton: null,
    });
  });
  it('dernière évaluation et en-tête de la fiche', () => {
    expect(ligneEvaluee({ current: evaluation(), scopes: ['p1', 'p2'] })).toBe('Évaluée le 03/10/2026 · 2 périmètres');
    expect(ligneEvaluee({ current: null, scopes: [] })).toBe('Jamais évaluée · aucun périmètre');
    expect(
      pucesFiche({
        critical: 'Oui',
        hds: 'Oui',
        certificateState: ['Expire ≤ 90 j', 'mid'] as Fournisseur['certificateState'],
      }),
    ).toEqual([
      { libelle: 'Critique', ton: 'bad' },
      { libelle: 'Hébergeur HDS', ton: 'info' },
      { libelle: 'Certificat à renouveler', ton: 'warn' },
    ]);
    expect(
      pucesFiche({ critical: 'Non', hds: '', certificateState: ['Valide', 'ok'] as Fournisseur['certificateState'] }),
    ).toEqual([]);
  });
  it('pied de la fiche : auteur et date de la matrice RACI, heure de Paris', () => {
    expect(ligneModificationRaci(null)).toBeNull();
    expect(ligneModificationRaci({ misAJourPar: 'personne.fictive', misAJourLe: '2026-11-27T09:05:00.000Z' })).toBe(
      'Matrice RACI modifiée par personne.fictive le 27/11/2026 à 10:05',
    );
  });
});

describe('liste compacte qui se déplie', () => {
  const a = fournisseur({
    current: evaluation({ meets: 2, notMeets: 1 }),
    scopes: ['p1'],
    certs: [{ type: 'ISO 27001', validUntil: '2027-01-15', received: '2026-01-20', scope: 'Hébergement fictif' }],
    controls: [{ id: 'c1', t: 'Revue fictive', freq: 12, last: '2026-06-01', result: 'Conforme' }],
    controlSummary: { enRetard: 0, aRealiser: 0, nonConformes: 0, total: 1, prochain: '2027-06-01' },
  });
  const b = fournisseur({ id: 'SUP-002', name: 'Hébergeur fictif', sso: 'N/A', mfa: 'Oui', critical: '', hds: 'Oui' });
  const props = (p: Partial<ListeFournisseursVerreProps> = {}): ListeFournisseursVerreProps => ({
    affiches: [a, b],
    modifier: true,
    recherche: '',
    aujourdhui: '2026-11-27',
    onFiche: () => undefined,
    onEvaluer: () => undefined,
    onHistorique: () => undefined,
    onPerimetres: () => undefined,
    onRaci: () => undefined,
    cellule: (f, champ) => <span data-champ={champ}>{f[champ]}</span>,
    ...p,
  });
  it('repliée par défaut : deux dalles, aucun détail, chevrons nommés', () => {
    const h = html(<ListeFournisseursVerre {...props()} />);
    expect(h).not.toContain('<table');
    expect(h.match(/<article/g)).toHaveLength(2);
    expect(h).toContain('vb-fournisseurs');
    expect(h).not.toContain('fsv-detail');
    expect(h).toContain('aria-label="Ouvrir la fiche de Éditeur fictif"');
    expect(h.match(/class="fsv-protections"/g)).toHaveLength(2);
    expect(texte(h)).toContain('Sans objet');
    expect(texte(h)).toContain('BastionEn cours');
    expect(texte(h)).not.toContain('SSO ?');
    // Deux boutons « Détails » repliés ; le troisième aria-expanded est celui du menu « Non évalué » du fournisseur non
    // évalué (droit de modifier).
    expect(h.match(/aria-expanded="false"/g)).toHaveLength(3);
    const deplier = (h.match(/<button[^>]*>/g) ?? []).filter((x) => x.includes('class="fsv-deplier"'));
    expect(deplier).toHaveLength(2);
    for (const x of deplier) expect(x).toContain('aria-expanded="false"');
    expect(h).toContain('aria-label="Non évalué : évaluer Hébergeur fictif"');
    expect(h).toContain('aria-label="Déplier Éditeur fictif"');
    expect(h).toContain('aria-label="Déplier Hébergeur fictif"');
    expect(texte(h)).toContain('1 critère non satisfait');
    expect(texte(h)).toContain('06/2027');
  });
  it('une ligne dépliée : un seul détail, relié à son chevron, avec les commandes de la ligne', () => {
    const h = html(<ListeFournisseursVerre {...props({ ouvertInitial: 'SUP-001' })} />);
    expect(h.match(/class="[^"]*fsv-detail"/g)).toHaveLength(1);
    expect(h.match(/aria-expanded="true"/g)).toHaveLength(1);
    expect(h).toContain('aria-label="Replier Éditeur fictif"');
    expect(h).toMatch(/aria-controls="fsv-detail-0"/);
    expect(h).toContain('id="fsv-detail-0"');
    const t = texte(h);
    for (const attendu of [
      'Accès et rattachement',
      'Rattachement : Direction fictive',
      'contact@exemple.invalid',
      'ISO 27001',
      'jusqu’au 15/01/2027',
      'Expire dans 7 semaines : demander le renouvellement.',
      'Reçu le 20/01/2026 · périmètre : Hébergement fictif',
      'Revue fictive · 12 mois',
      '2 / 3',
      'critères satisfaits',
      'Évaluée le 03/10/2026 · 1 périmètre',
    ])
      expect(t, attendu).toContain(attendu);
    for (const nom of [
      'Ouvrir la fiche de Éditeur fictif',
      'Nouvelle évaluation de Éditeur fictif',
      'Qui décide quoi pour Éditeur fictif',
      'Historique des évaluations de Éditeur fictif',
      'Périmètres de rattachement de Éditeur fictif',
      'Modifier le suivi de Éditeur fictif',
    ])
      expect(h, nom).toContain(`aria-label="${nom}"`);
    // Édition directe de SSO, MFA, criticité et HDS : gardée dans le détail.
    for (const champ of ['sso', 'mfa', 'bastion', 'critical', 'hds']) expect(h).toContain(`data-champ="${champ}"`);
  });
  it('sans le droit de modifier : ni nouvelle évaluation ni édition directe', () => {
    const h = html(<ListeFournisseursVerre {...props({ ouvertInitial: 'SUP-001', modifier: false })} />);
    expect(h).not.toContain('Nouvelle évaluation');
    expect(h).not.toContain('Modifier le suivi');
    expect(h).toContain('aria-label="Qui décide quoi pour Éditeur fictif"');
  });
});

describe('registre en style « Verre »', () => {
  const f = fournisseur();
  const props = (p: Partial<FournisseursStudioProps> = {}): FournisseursStudioProps => ({
    tous: [f],
    affiches: [f],
    chargement: false,
    disponible: true,
    modifier: true,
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
    cellule: (x, champ) => x[champ],
    ...p,
  });
  it('tuiles en « oui / services SaaS » et liste qui se déplie à la place du tableau', () => {
    const h = html(<FournisseursStudio {...props({ verre: true })} />);
    const t = texte(h);
    expect(t).toContain('11 / 14');
    expect(t).toContain('3 sans MFA confirmée');
    expect(t).toContain('8 / 14');
    expect(t).toContain('6 sans SSO confirmé');
    expect(t).toContain('La dalle ouvre la fiche.');
    expect(h).toContain('vb-fournisseurs');
    expect(h).not.toContain('fs-table');
    expect(h).not.toContain('Vue détaillée');
  });
  it('hors du style « Verre », le registre compact reste inchangé', () => {
    const h = html(<FournisseursStudio {...props()} />);
    expect(h).toContain('fs-table');
    expect(h).not.toContain('vb-fournisseurs');
    expect(texte(h)).toContain('79 %');
  });
});

describe('branchement sur le style d’instance', () => {
  const lire = (f: string) => readFileSync(new URL(`../src/pilotage/${f}`, import.meta.url), 'utf8');
  it('la liste, la fiche du fournisseur et la fenêtre de l’indicateur suivent le style « Verre »', () => {
    expect(lire('Fournisseurs.tsx')).toContain("verre = useMe().appearance.style === 'verre'");
    expect(lire('FichesObjectifs.tsx')).toContain("const verre = useMe().appearance.style === 'verre';");
    // Les fenêtres à onglets gardent leur défilement : pas de découpage en parties par-dessus les onglets.
    // Lot 2 : la fenêtre « Verre » de la fiche est composée à part (FenetreFicheVerre), même classe de cadre.
    expect(lire('FicheFournisseurVerre.tsx')).toContain(
      "classNames={{ content: 'fsv-fiche-fenetre fiche-defilement' }}",
    );
    expect(lire('Fournisseurs.tsx')).toContain('<FenetreFicheVerre');
    expect(lire('FicheIndicateurVerre.tsx')).toContain("'objectifs-fiche indv-fenetre fiche-defilement'");
  });
});

describe('fiche du fournisseur « Verre » : revue de goût visuel (demande du RSSI du 13/12/2026)', () => {
  const lire = (f: string) => readFileSync(new URL(`../src/pilotage/${f}`, import.meta.url), 'utf8');
  it('fenêtre ancrée en haut en Verre seulement, panneaux qui défilent atteignables au clavier', () => {
    // Lot 2 : la fenêtre « Verre » (Modal.Root, centrage par défaut désactivé) est ancrée en haut ; les autres styles
    // gardent la fenêtre centrée.
    const src = lire('Fournisseurs.tsx');
    expect(src).toMatch(/<Modal\s+opened=\{!!ficheOuverte\}\s+onClose=\{fermerFiche\}\s+size="xl"\s+centered/);
    const fiche = lire('FicheFournisseurVerre.tsx');
    expect(fiche.slice(fiche.indexOf('<Modal.Root'), fiche.indexOf('<Modal.Overlay'))).not.toContain('centered');
    expect(fiche.match(/<Tabs\.Panel value="[a-z]+" tabIndex=\{0\}>/g)).toHaveLength(5);
    expect(fiche).toContain('className="fsv-fiche__onglets"');
  });
  it('« Évaluer le fournisseur » remplace « Nouvelle évaluation » dans la fiche, même action', () => {
    const fiche = lire('FicheFournisseurVerre.tsx');
    expect(fiche).toMatch(/className="fsv-action" onClick=\{onEvaluer\}>\s*Évaluer le fournisseur/);
    expect(fiche).not.toContain('Nouvelle évaluation');
  });
  it('une seule échelle de titres de section : h3.fsv-etiquette dans la fiche Verre, texte-titre ailleurs', () => {
    const src = lire('Fournisseurs.tsx');
    expect(src).toContain(
      'verre ? <h3 className="fsv-etiquette">{titre}</h3> : <Text className="texte-titre">{titre}</Text>',
    );
    for (const t of ["titreSection('Certificats')", "titreSection('Contrôles à effectuer')"]) expect(src).toContain(t);
    expect(src).toContain('<h3 className="fsv-etiquette">Critères d’évaluation rattachés</h3>');
    expect(lire('FicheFournisseurVerre.tsx')).toContain(
      '<h3 className="fsv-etiquette">Historique des évaluations</h3>',
    );
    expect(lire('GroupesDuFournisseur.tsx')).toContain(
      '<h3 className="fsv-etiquette">Groupes de machines maintenus</h3>',
    );
    expect(lire('MatriceRaci.tsx')).toContain('<h3 className="fsv-etiquette" data-fiche-section="Matrice RACI">');
  });
  it('aides raccourcies en Verre, libellés d’origine gardés dans les autres styles', () => {
    const groupes = lire('GroupesDuFournisseur.tsx');
    expect(groupes).toContain('Rattachez un groupe depuis Vulnérabilités › Machines.');
    expect(groupes).toMatch(/se fait depuis la fenêtre du groupe \(Vulnérabilités ›\s+Machines\)\./);
    const raci = lire('MatriceRaci.tsx');
    expect(raci).toContain('Créer la matrice RACI part d’un modèle de sept activités, modifiable ensuite.');
    expect(raci).toContain('(sept activités ; le fournisseur, RSSI, DSI et Référent métier), modifiable ensuite.');
  });
  it('onglet « Fiche » : grille à deux colonnes, nom et rattachement face au contact, notes en pleine largeur ; lot 2 : contact principal rappelé, HDS, MFA et SSO réglables, cases sur leur ligne', () => {
    const src = lire('Fournisseurs.tsx');
    const grille = src.slice(src.indexOf('const identiteVerre'), src.indexOf('const titreSection'));
    const ordre = [
      '<div className="fsv-identite__noms">',
      '{champNom}',
      '{champRattachement}',
      '<RappelContactVerre fournisseurId={fournisseur.id} contactRegistre={contact} />',
      '{champBastion}',
      "{choix('Hébergeur HDS', AIDES.hds, hds, setHds, true)}",
      "{choix('MFA', AIDES.mfa, mfa, setMfa, false)}",
      "{choix('SSO', AIDES.sso, sso, setSso, false)}",
      '<div className="fsv-identite__large fsv-identite__cases">',
      '{caseSaas}',
      '{caseCritique}',
      '<div className="fsv-identite__large">{champNotes}</div>',
      '<Alert className="fsv-identite__large fsv-alerte-mfa">{messageMfa}</Alert>',
    ].map((x) => grille.indexOf(x));
    expect(ordre.every((x) => x >= 0)).toBe(true);
    expect([...ordre].sort((a, b) => a - b)).toEqual(ordre);
    expect(src).toContain('identite={identiteVerre}');
    // Le champ texte « Contact » n'est plus saisi dans la fiche « Verre » ; il reste celui des autres styles.
    expect(grille).not.toContain('{champContact}');
    expect(src.slice(src.indexOf('const identite = ('), src.indexOf('const identiteVerre'))).toContain(
      '{champContact}',
    );
  });
});

describe('indicateurs, ajout et pages voisines (demandes du RSSI du 12/12/2026)', () => {
  const tous = [
    fournisseur({ id: 'A', current: null, critical: 'Oui', saas: true, mfa: 'Non' }),
    fournisseur({
      id: 'B',
      current: evaluation(),
      toReview: true,
      critical: '',
      saas: true,
      mfa: 'Oui',
      controlSummary: { enRetard: 2, aRealiser: 0, nonConformes: 0, total: 2, prochain: null },
    }),
    fournisseur({
      id: 'C',
      current: evaluation(),
      critical: 'Oui',
      saas: false,
      mfa: '',
      controlSummary: { enRetard: 1, aRealiser: 1, nonConformes: 0, total: 3, prochain: null },
    }),
  ];
  it('six indicateurs ; seuls ceux qui ont un filtre de la liste en portent un', () => {
    const k = indicateursFournisseurs(tous);
    expect(k.map((x) => [x.libelle, x.valeur])).toEqual([
      ['Fournisseurs', 3],
      ['Non évalués', 1],
      ['À réévaluer', 1],
      ['Critiques', 2],
      ['SaaS sans MFA confirmée', 1],
      ['Contrôles en retard', 3],
    ]);
    expect(k.filter((x) => x.filtre).map((x) => [x.cle, x.filtre])).toEqual([
      ['tous', { filtre: 'all', type: 'all' }],
      ['non-evalues', { filtre: 'noneval', type: 'all' }],
      ['a-reevaluer', { filtre: 'reeval', type: 'all' }],
      ['critiques', { filtre: 'crit', type: 'all' }],
      ['saas-sans-mfa', { filtre: 'nomfa', type: 'saas' }],
    ]);
    expect(indicateursFournisseurs([]).every((x) => x.valeur === 0 && !x.ton)).toBe(true);
  });
  const props = (p: Partial<FournisseursStudioProps> = {}): FournisseursStudioProps => ({
    tous,
    affiches: tous,
    chargement: false,
    disponible: true,
    modifier: true,
    recherche: '',
    filtre: 'all',
    type: 'all',
    situations: [{ value: 'all', label: 'Tous' }],
    mfa: { oui: 1, saas: 2, pct: 50 },
    sso: { oui: 2, saas: 2, pct: 100 },
    onRecherche: () => undefined,
    onFiltre: () => undefined,
    onType: () => undefined,
    onCreer: () => undefined,
    onFiche: () => undefined,
    onEvaluer: () => undefined,
    onHistorique: () => undefined,
    onPerimetres: () => undefined,
    cellule: (x, champ) => x[champ],
    verre: true,
    ...p,
  });
  it('rangée d’indicateurs à la place des liens et de la légende ; filtres en boutons, état pressé', () => {
    const h = html(<FournisseursStudio {...props({ filtre: 'crit' })} />);
    expect(h).toContain('aria-label="Indicateurs des fournisseurs"');
    expect(h).not.toContain('vb-liens');
    expect(h).not.toContain('class="fs-caption"');
    expect(h.match(/<button type="button" class="fsv-kpi fsv-kpi--filtre"/g)).toHaveLength(5);
    expect(h.match(/<div class="fsv-kpi"/g)).toHaveLength(1);
    expect(h).toMatch(/aria-pressed="true"[^>]*>(<[^>]+>)*2<\/span><span class="fsv-kpi__libelle">Critiques/);
    expect(texte(h)).toContain('3Contrôles en retard');
  });
  it('ajout en bouton rond « + » nommé ; « … » vers les trois pages voisines ; rien pour le lecteur', () => {
    const h = html(<FournisseursStudio {...props()} />);
    expect(h).toContain('aria-label="Ajouter un fournisseur"');
    expect(h).toMatch(/class="[^"]*outil-rond fs-ajouter/);
    expect(h).toContain('aria-label="Autres pages des fournisseurs"');
    expect(RUBRIQUES_VOISINES.map(([vers]) => vers)).toEqual([
      '/pilotage/criteres-fournisseurs',
      '/pilotage/evaluations-clausier',
      '/pilotage/fournisseurs-perimetre',
    ]);
    expect(html(<FournisseursStudio {...props({ modifier: false })} />)).not.toContain('Ajouter un fournisseur');
  });
  it('dalle : ouverture sur toute sa surface, « Non évalué » en menu d’évaluation avec le droit de modifier', () => {
    const liste = (p: Partial<ListeFournisseursVerreProps> = {}) =>
      html(
        <ListeFournisseursVerre
          affiches={tous}
          modifier
          recherche=""
          aujourdhui="2026-12-12"
          onFiche={() => undefined}
          onEvaluer={() => undefined}
          onClausier={() => undefined}
          onHistorique={() => undefined}
          onPerimetres={() => undefined}
          onRaci={() => undefined}
          cellule={() => null}
          {...p}
        />,
      );
    const h = liste();
    // Bouton d'ouverture de la dalle (dessin Codex, lien étiré en CSS) : un par dalle.
    expect(h.match(/<button type="button" class="fsv-ouvrir"/g)).toHaveLength(3);
    // « Non évalué » : bouton de menu, distinct du bouton d'ouverture (au-dessus de lui en CSS), point du bilan gardé.
    expect(h).toContain('aria-label="Non évalué : évaluer Éditeur fictif"');
    expect(h.match(/class="fsv-bilan fsv-bilan--bouton"/g)).toHaveLength(1);
    expect(h).toMatch(/<button[^>]*class="fsv-bilan fsv-bilan--bouton"[^>]*aria-haspopup="menu"/);
    for (const ouvrir of h.match(/<button type="button" class="fsv-ouvrir"[^]*?<\/button>/g) ?? [])
      expect(ouvrir).not.toContain('fsv-bilan');
    expect(texte(h)).toContain('MFANon renseigné');
    // Sans droit : le bilan reste un texte.
    const lecteur = liste({ modifier: false });
    expect(lecteur).not.toContain('fsv-bilan--bouton');
    expect(lecteur).toContain('<span class="fsv-bilan" data-tone="neutral">Non évalué</span>');
  });
  it('dalle ouverte marquée ; détail juste après elle tant que la grille n’est pas mesurée', () => {
    const h = html(
      <ListeFournisseursVerre
        affiches={tous}
        modifier={false}
        recherche=""
        aujourdhui="2026-12-12"
        ouvertInitial="B"
        onFiche={() => undefined}
        onEvaluer={() => undefined}
        onHistorique={() => undefined}
        onPerimetres={() => undefined}
        onRaci={() => undefined}
        cellule={() => null}
      />,
    );
    expect(h.match(/data-ouvert="true"/g)).toHaveLength(1);
    expect(h).toMatch(/data-carte="B"[^>]*data-ouvert="true"/);
    const ordre = ['data-carte="A"', 'data-carte="B"', 'id="fsv-detail-1"', 'data-carte="C"'].map((x) => h.indexOf(x));
    expect(ordre.every((x, i) => x > 0 && (i === 0 || x > ordre[i - 1]!))).toBe(true);
  });
});
