/* Jeu de données de test, entièrement fictif et cohérent : une petite organisation avec ses processus, objectifs,
   indicateurs (atteints, non atteints, non mesurés, calculés, satisfaction), parties intéressées, fournisseurs évalués,
   écarts, plans d'audit, une revue de direction, un référentiel de démonstration, une méthode de risque, des risques
   appréciés, des actions, une série récurrente reliés entre eux, et le résultat fictif d'une synchronisation de Tenable
   Security Center pour le module Vulnérabilités, complétés des rubriques restées vides jusqu'au 15/12/2026 (demo-rubriques.ts :
   groupes de machines, produits surveillés, surface externe, Active Directory, tendances, contacts des fournisseurs, « Qui
   décide quoi », documents et liens). Aucun texte normatif, aucun nom réel.
   Chargé uniquement à la demande (`suivi jeu-de-test`), jamais automatiquement, et refusé sur une instance qui contient
   déjà des données de pilotage : les données de départ restent vides. Les écritures passent par l'API publique
   (mêmes validations que l'interface), sauf exceptions dites sur place (état de l'outil de suivi, état clos d'un écart,
   synchronisations fictives de Tenable rangées par le chemin d'écriture de l'exécutant : demo-vulnerabilites.ts). Les
   dates sont relatives au jour du chargement : retards et échéances à venir existent toujours. */
import crypto from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { matriceRaciModele, methodTemplate, type LettreRaci } from '@suivi/shared';
import type { JsonObject } from '@suivi/shared/legacy';
import { sql } from 'kysely';
import type { Services } from './services.js';
import { couvertureEtDda, etudeEbios, rattacherStandards, type BilanNormes } from './demo-normes.js';
import { modulesAnnexes, type BilanAnnexes } from './demo-annexes.js';
import { modulesComplements, resultatsRecurrences, type BilanComplements } from './demo-complements.js';
import { modulesVulnerabilites, type BilanVulnerabilites } from './demo-vulnerabilites.js';
import { etudeScenariosEbios, type BilanScenariosEbios } from './demo-scenarios-ebios.js';
import { modulesRubriques, type BilanRubriques } from './demo-rubriques.js';

export const ORGANISATION_TEST = 'Établissement de santé fictif (démonstration)';
type Json = Record<string, unknown>;

const decaler = (jours: number) => new Date(Date.now() + jours * 86400e3).toISOString().slice(0, 10);

/** État historique du jeu de test (objets de l'outil de suivi). Pur : testable sans base. */
export function etatJeuDeTest(): Json {
  const aujourdhui = decaler(0);
  const annee = new Date().getFullYear();
  return {
    scope: {
      organisation: ORGANISATION_TEST,
      text: 'Accueil, prise en charge des patients, dossier patient informatisé et hébergement des données de santé de l’établissement fictif et de ses établissements partenaires.',
      interfaces:
        'Hébergeur de données de santé fictif, éditeur du logiciel de dossiers fictif, prestataire de maintenance fictif, autorité de tutelle fictive, établissements partenaires fictifs.',
      issues:
        'Évolution de la législation sur les données de santé\nMenace cyber sur les dossiers\nCompétences internes en sécurité\nDépendance à un hébergeur unique',
      exclusions: 'Mesures sans objet : voir la déclaration d’applicabilité (démonstration).',
    },
    processes: [
      {
        id: 'PR1',
        name: 'Direction et pilotage de l’établissement',
        family: 'Management',
        owner: 'Direction',
        purpose: 'Définir les orientations et les moyens.',
      },
      {
        id: 'PR2',
        name: 'Accueil et prise en charge des patients',
        family: 'Réalisation',
        owner: 'Responsable accueil',
        purpose: 'Accueillir les patients et assurer leur prise en charge.',
        inputs: 'Demandes d’admission',
        outputs: 'Dossiers patients ouverts et suivis',
        sequence: 'Après le pilotage, avant la facturation',
        controlCriteria: 'Délai de première réponse ; satisfaction des patients',
        resources: 'Équipe d’accueil, logiciel de dossiers',
        evaluation: 'Revue trimestrielle du processus',
      },
      {
        id: 'PR3',
        name: 'Achats et prestataires',
        family: 'Support',
        owner: 'Responsable achats',
        purpose: 'Choisir et suivre les prestataires externes.',
      },
      {
        id: 'PR4',
        name: 'Systèmes d’information',
        family: 'Support',
        owner: 'RSI',
        purpose: 'Exploiter et protéger les systèmes.',
      },
      {
        id: 'PR5',
        name: 'Amélioration continue',
        family: 'Management',
        owner: 'Responsable qualité',
        purpose: 'Traiter écarts, audits et revues.',
      },
      { id: 'PR6', name: 'Gestion documentaire', family: 'Support', owner: 'Assistante de direction', purpose: '' },
    ],
    objectives: [
      {
        id: 'OBJ1',
        name: 'Garantir la satisfaction des patients',
        due: `${annee}-12-31`,
        owner: 'Responsable accueil',
        processes: ['PR2'],
        enjeux: ['Attentes des patients : qualité d’accueil'],
      },
      {
        id: 'OBJ2',
        name: 'Maîtriser les accès aux systèmes',
        due: `${annee}-12-31`,
        owner: 'RSI',
        processes: ['PR4', 'PR3'],
        enjeux: ['Menace cyber : comptes compromis', 'Législation données de santé : exigences d’accès'],
      },
      {
        id: 'OBJ3',
        name: 'Réduire les écarts d’audit',
        due: `${annee + 1}-06-30`,
        owner: 'Responsable qualité',
        processes: ['PR5'],
        enjeux: [],
      },
      {
        id: 'OBJ4',
        name: 'Formaliser la gouvernance',
        due: `${annee + 1}-03-31`,
        owner: 'Direction',
        processes: [],
        enjeux: [],
      },
    ],
    indicators: [
      {
        id: 'IND1',
        obj: 'OBJ1',
        name: 'Taux de satisfaction des patients',
        category: 'satisfaction',
        source: 'Enquête annuelle de satisfaction (fictive)',
        dir: '≥',
        target: 0.85,
        owner: 'Responsable accueil',
        freq: 'Annuelle',
        values: [
          { date: `${annee - 1}-12-15`, v: 0.78, hist: `${annee - 1}`, note: 'Année précédente' },
          { date: `${annee}-06-30`, v: 0.88, note: 'Enquête' },
        ],
      },
      {
        id: 'IND2',
        obj: 'OBJ1',
        name: 'Délai moyen de première réponse (jours)',
        dir: '≤',
        target: 3,
        owner: 'Responsable accueil',
        freq: 'Mensuelle',
        values: [
          { date: `${annee}-03-31`, v: 4 },
          { date: `${annee}-06-30`, v: 5 },
        ],
      },
      { id: 'IND3', obj: 'OBJ2', name: 'Services SaaS avec MFA', calc: 'saasMfa', dir: '≥', target: 0.9, values: [] },
      { id: 'IND4', obj: 'OBJ2', name: 'Services SaaS avec SSO', calc: 'saasSso', dir: '≥', target: 0.9, values: [] },
      {
        id: 'IND5',
        obj: 'OBJ2',
        name: 'Comptes revus dans l’année',
        dir: '≥',
        target: 1,
        values: [{ date: `${annee}-05-15`, v: 1 }],
      },
      {
        id: 'IND6',
        obj: 'OBJ3',
        name: 'Écarts majeurs ouverts',
        calc: 'interneNcMajOpen',
        dir: '≤',
        target: 0,
        values: [],
      },
      { id: 'IND7', obj: 'OBJ3', name: 'Délai moyen de clôture des écarts (jours)', dir: '≤', target: 60, values: [] },
      { id: 'IND8', obj: 'OBJ4', name: 'Politiques revues dans l’année', dir: '', target: '', values: [] },
    ],
    interested: [
      {
        id: 'PI1',
        name: 'Patients',
        type: 'Externe',
        cat: 'Patient ou usager',
        needs: 'Accueil de qualité, confidentialité',
        req: 'Respect de la vie privée',
        addressed: 'Oui',
        how: 'Charte d’accueil',
        owner: 'Responsable accueil',
        reviewed: decaler(-120),
      },
      {
        id: 'PI2',
        name: 'Autorité de tutelle fictive',
        type: 'Externe',
        cat: 'Autorité ou régulateur',
        needs: 'Conformité réglementaire',
        req: 'Déclarations annuelles',
        addressed: 'Partiel',
        how: 'Suivi des déclarations',
        owner: 'Direction',
        reviewed: decaler(-500),
      },
      {
        id: 'PI3',
        name: 'Personnel',
        type: 'Interne',
        cat: 'Personnel',
        needs: 'Outils fiables, formation',
        req: '',
        addressed: 'Oui',
        how: 'Plan de formation',
        owner: 'Direction',
        reviewed: decaler(-60),
      },
      {
        id: 'PI4',
        name: 'Établissements partenaires',
        type: 'Externe',
        cat: 'Partenaire',
        needs: 'Échanges sécurisés',
        req: 'Clauses de confidentialité',
        addressed: 'Non',
        how: '',
        owner: 'Responsable achats',
        reviewed: '',
      },
      {
        id: 'PI5',
        name: 'Hébergeur de données fictif',
        type: 'Externe',
        cat: 'Fournisseur ou prestataire',
        needs: 'Contrat à jour',
        req: 'Certificat valide',
        addressed: 'Oui',
        how: 'Suivi du certificat',
        owner: 'RSI',
        reviewed: decaler(-30),
      },
      {
        id: 'PI6',
        name: 'Conseil d’administration',
        type: 'Interne',
        cat: 'Instance de gouvernance',
        needs: 'Tableaux de bord',
        req: '',
        addressed: 'Oui',
        how: 'Revue de direction',
        owner: 'Direction',
        reviewed: decaler(-90),
      },
    ],
    swots: [
      {
        id: 'SW1',
        process: 'PR2',
        date: decaler(-45),
        author: 'Responsable accueil',
        version: '1',
        S: [{ text: 'Équipe stable' }],
        W: [{ text: 'Charge de travail en pointe' }],
        O: [{ text: 'Téléconsultation fictive' }],
        T: [{ text: 'Évolution des exigences réglementaires' }],
      },
    ],
    roles: [
      {
        id: 'RL1',
        name: 'Direction',
        role: 'Direction',
        resp: 'Politique, ressources, revue de direction',
        resources: 'Budget annuel',
        commitment: 'Engagement signé',
      },
      {
        id: 'RL2',
        name: 'Responsable qualité',
        role: 'Responsable qualité',
        resp: 'Système de management, audits',
        resources: '0,5 ETP',
        commitment: '',
      },
      {
        id: 'RL3',
        name: 'RSI',
        role: 'Responsable des systèmes d’information',
        resp: 'Sécurité opérationnelle',
        resources: '1 ETP',
        commitment: '',
      },
    ],
    reviews: [
      {
        id: 'R1',
        title: 'Revue de direction du premier semestre',
        date: decaler(-200),
        participants: 'Direction, responsable qualité, RSI',
        inputs: {},
        decisions: [],
        followup: '',
      },
    ],
    suppliers: [
      {
        id: 'SUP-001',
        name: 'Hébergeur de données fictif',
        saas: true,
        sso: 'Oui',
        mfa: 'Oui',
        critical: 'Oui',
        hds: 'Oui',
        rattachement: 'Cloud',
        contact: 'contact@exemple.invalid',
        notes: 'Hébergement des dossiers (fictif).',
        certs: [{ type: 'HDS', validUntil: decaler(400), received: decaler(-50), scope: 'Hébergement', location: '' }],
        controls: [
          {
            id: 'ctl-1',
            t: 'Vérifier l’activation de l’authentification multifacteur',
            ref: '',
            freq: 12,
            last: decaler(-100),
            result: 'Conforme',
            comment: '',
          },
          { id: 'ctl-2', t: 'Revue des accès', ref: '', freq: 6, last: decaler(-250), result: 'Conforme', comment: '' },
        ],
      },
      {
        id: 'SUP-002',
        name: 'Messagerie collaborative fictive',
        saas: true,
        sso: 'En cours',
        mfa: 'Oui',
        critical: 'Non',
        hds: 'Non',
        rattachement: '',
        contact: '',
        notes: '',
        certs: [],
        controls: [
          { id: 'ctl-3', t: 'Vérifier l’intégration au SSO', ref: '', freq: 12, last: '', result: '', comment: '' },
        ],
      },
      {
        id: 'SUP-003',
        name: 'Logiciel de dossiers fictif',
        saas: true,
        sso: 'Non',
        mfa: 'Non',
        critical: 'Oui',
        hds: 'Oui',
        rattachement: 'Cloud',
        contact: '',
        notes: 'MFA à activer.',
        certs: [{ type: 'ISO 27001', validUntil: decaler(-20), received: decaler(-400), scope: '', location: '' }],
        controls: [],
      },
      {
        id: 'SUP-004',
        name: 'Prestataire de maintenance fictif',
        saas: false,
        sso: '',
        mfa: '',
        critical: 'Non',
        hds: 'Non',
        rattachement: '',
        contact: '',
        notes: '',
        certs: [],
        controls: [],
      },
      {
        id: 'SUP-005',
        name: 'Outil de visioconférence fictif',
        saas: true,
        sso: 'Oui',
        mfa: 'Oui',
        critical: 'Non',
        hds: 'Non',
        rattachement: '',
        contact: '',
        notes: '',
        certs: [],
        controls: [
          {
            id: 'ctl-4',
            t: 'Revue du service',
            ref: '',
            freq: 12,
            last: decaler(-400),
            result: 'Non conforme',
            comment: '',
          },
        ],
      },
    ],
    plans: [
      {
        id: 'PL1',
        type: 'audit',
        title: 'Audit interne du premier semestre',
        start: `${annee}-03-10`,
        end: `${annee}-03-12`,
        status: 'Réalisé',
        done: `${annee}-03-12`,
        owner: 'Responsable qualité',
        scope: 'Processus PR2 et PR4',
      },
      {
        id: 'PL2',
        type: 'audit',
        title: 'Audit interne du second semestre',
        start: decaler(40),
        end: decaler(42),
        status: 'Planifié',
        owner: 'Responsable qualité',
        scope: 'Processus PR3 et PR5',
      },
      {
        id: 'PL3',
        type: 'exo',
        title: 'Exercice de restauration',
        start: decaler(-60),
        end: decaler(-59),
        status: 'Planifié',
        owner: 'RSI',
        scope: 'Restauration des sauvegardes',
      },
      {
        id: 'PL4',
        type: 'formation',
        title: 'Formation à la sécurité des accès',
        start: decaler(20),
        end: decaler(20),
        status: 'Planifié',
        owner: 'Direction',
      },
      {
        id: 'PL5',
        type: 'sensi',
        title: 'Sensibilisation des nouveaux arrivants',
        start: decaler(-10),
        end: decaler(-10),
        status: 'Réalisé',
        done: decaler(-10),
        owner: 'RSI',
      },
    ],
    frameworks: [],
    today: aujourdhui,
  };
}

export interface BilanChargement {
  etat: string;
  referentiel: string | null;
  methode: string | null;
  risques: number;
  actions: number;
  ecarts: number;
  serie: number;
  liens: number;
  criteres: number;
  /** Couples critère ↔ fournisseur rattachés (ADR 0098). */
  rattachementsCriteres: number;
  evaluations: number;
  /** Matrices RACI fictives des fournisseurs (ADR 0113). */
  matricesRaci: number;
  normes: BilanNormes | null;
  annexes: BilanAnnexes | null;
  complements: BilanComplements | null;
  /** Tâches récurrentes : occurrences générées par l’automate et résultats enregistrés. */
  recurrences: { occurrences: number; resultats: number } | null;
  /** Module Vulnérabilités : instance Tenable fictive inactive et deux synchronisations fictives (aucun appel sortant). */
  vulnerabilites: BilanVulnerabilites | null;
  /** Étude EBIOS RM de la vue « Scénarios » de la carte des risques (ADR 0118, lot 3). */
  scenariosEbios: BilanScenariosEbios | null;
  /** Rubriques complétées le 15/12/2026 : rôles et groupes de machines, produits surveillés, surface externe (Silène
      fictif), Active Directory, tendances, contacts des fournisseurs, « Qui décide quoi », documents et liens. */
  rubriques: BilanRubriques | null;
}

/** Charge le jeu de test par l'API publique, au nom d'un compte administrateur existant (session temporaire). */
export async function chargerJeuDeTest(
  svc: Services,
  app: FastifyInstance,
  compte: string,
  cfg: { publicUrl: string },
): Promise<BilanChargement> {
  const u = await svc.db.k
    .selectFrom('users')
    .select('id')
    .where(sql<string>`lower(username)`, '=', sql<string>`lower(${compte})`)
    .where('disabled', '=', false)
    .executeTakeFirst();
  if (!u) throw new Error(`Compte inconnu ou désactivé : ${compte}`);
  const jeton = crypto.randomBytes(32).toString('base64url');
  const csrf = crypto.randomBytes(24).toString('base64url');
  const hash = crypto.createHash('sha256').update(jeton).digest();
  await svc.db.k
    .insertInto('sessions')
    .values({
      id_hash: hash,
      user_id: u.id,
      csrf,
      mfa_ok: true,
      ip: '127.0.0.1',
      user_agent: 'jeu-de-test',
      expires_at: sql<Date>`now() + interval '1 hour'`,
    })
    .execute();
  const origine = new URL(cfg.publicUrl).origin;
  let appels = 0;
  const appel = async (
    method: 'GET' | 'POST' | 'PUT' | 'PATCH',
    url: string,
    json?: unknown,
    headers: Record<string, string> = {},
  ) => {
    // Le chargement envoie plusieurs centaines de requêtes : l'adresse source change tous les 300 appels pour ne pas
    // épuiser la limite par adresse (RATE_LIMIT_PER_MINUTE) d'une instance réglée bas.
    const res = await app.inject({
      method,
      url,
      remoteAddress: `127.0.${Math.floor(appels++ / 300) % 250}.1`,
      headers: {
        'x-forwarded-proto': 'https',
        host: new URL(cfg.publicUrl).host,
        cookie: `suivi_sid=${jeton}; __Host-suivi_sid=${jeton}`,
        ...(method === 'GET' ? {} : { origin: origine, 'x-csrf-token': csrf }),
        // Corps binaire (dépôt d'un document) ou JSON.
        ...(Buffer.isBuffer(json)
          ? { 'content-type': 'application/octet-stream' }
          : json !== undefined
            ? { 'content-type': 'application/json' }
            : {}),
        ...headers,
      },
      payload: Buffer.isBuffer(json) ? json : json !== undefined ? JSON.stringify(json) : undefined,
    });
    return res;
  };
  const exiger = async <T>(res: Awaited<ReturnType<typeof appel>>, quoi: string): Promise<T> => {
    if (res.statusCode >= 400) throw new Error(`${quoi} : ${res.statusCode} ${res.body}`);
    return (res.body ? res.json() : {}) as T;
  };
  try {
    const bilan: BilanChargement = {
      etat: 'non',
      referentiel: null,
      methode: null,
      risques: 0,
      actions: 0,
      ecarts: 0,
      serie: 0,
      liens: 0,
      criteres: 0,
      rattachementsCriteres: 0,
      evaluations: 0,
      matricesRaci: 0,
      normes: null,
      annexes: null,
      complements: null,
      recurrences: null,
      vulnerabilites: null,
      scenariosEbios: null,
      rubriques: null,
    };
    const commun = '00000000-0000-4000-8000-000000000001';
    // 1) État de l'outil de suivi : refusé s'il contient déjà des données de pilotage.
    const lu = await appel('GET', '/api/suivi/etat');
    const courant = (await exiger<Json>(lu, 'Lecture de l’état')) as Json;
    const existants = ['processes', 'objectives', 'indicators', 'suppliers', 'findings', 'interested'].filter(
      (k) => Array.isArray(courant[k]) && (courant[k] as unknown[]).length > 0,
    );
    if (existants.length)
      throw new Error(
        `L’instance contient déjà des données de pilotage (${existants.join(', ')}) : le jeu de test se charge sur une instance vide.`,
      );
    const { today: _jour, ...jeu } = etatJeuDeTest();
    void _jour;
    // Écriture directe par le service : les modules repris vont dans leurs tables (ADR 0040), /legacy les refuse.
    await svc.db.tx(async (c, k) => {
      await k.selectFrom('app_state').select('id').where('id', '=', 1).forUpdate().execute();
      const r = await svc.legacy.nativeWrite(c, { ...courant, ...jeu } as JsonObject, null, null, 'Jeu de test');
      if (r.conflict) throw new Error('Écriture de l’état : conflit de version.');
    }, compte);
    bilan.etat = 'oui';
    // 2) Référentiels ISO/IEC 27001:2022 et HDS de la bibliothèque, rattachés au pilotage commun.
    const normes = await rattacherStandards({ appel, exiger, commun, decaler, methodeId: '' });
    bilan.referentiel = normes.iso.identifier;
    // 3) Méthode de risque publiée, trois risques appréciés.
    const methode = methodTemplate('ebios_rm');
    const apercuM = await exiger<{ previewId: string }>(
      await appel('POST', `/api/grc/${commun}/methods/preview`, { id: null, definition: methode }),
      'Simulation de la méthode',
    );
    const m = await exiger<{ methodId: string }>(
      await appel(
        'POST',
        `/api/grc/${commun}/methods/publish`,
        {
          id: null,
          definition: methode,
          previewId: apercuM.previewId,
          reason: 'Jeu de test fictif (méthode de recette).',
          confirm: 'PUBLIER',
        },
        { 'if-match': '"0"' },
      ),
      'Publication de la méthode',
    );
    bilan.methode = methode.name;
    const methodeId = m.methodId;
    const risque = (nom: string, code: string, domaine: string) => ({
      kind: 'risk',
      name: nom,
      data: {
        description: 'Risque fictif du jeu de test.',
        code,
        ownerId: null,
        methodId: m.methodId,
        methodVersion: 1,
        domain: domaine,
        entity: 'Association fictive',
        scope: 'Périmètre fictif',
        strategy: 'reduce',
        acceptanceReason: '',
        reviewAt: decaler(180),
        stages: {},
      },
    });
    const notes = { dimensions: { severity: 'impact_2' }, likelihood: 'likelihood_2', level: null, inputs: {} };
    const refs: Record<string, string> = {};
    for (const [nom, code, dom] of [
      ['Compromission d’un compte administrateur', 'R01', 'SSI'],
      ['Indisponibilité de l’hébergeur', 'R02', 'Continuité'],
      ['Perte de données de dossiers', 'R03', 'SSI'],
    ] as const) {
      const c = await exiger<{ id: string; version: number }>(
        await appel('POST', `/api/grc/${commun}/objects`, risque(nom, code, dom)),
        `Création du risque ${code}`,
      );
      refs[code] = c.id;
      const intention = {
        ratings: { gross: notes, residual: notes },
        rationale: 'Appréciation fictive documentée pour le jeu de test.',
        decision: 'draft',
      };
      const p = await exiger<{ previewId: string }>(
        await appel('POST', `/api/grc/${commun}/risks/${c.id}/preview`, intention),
        'Simulation du risque',
      );
      await exiger(
        await appel(
          'POST',
          `/api/grc/${commun}/risks/${c.id}/evaluate`,
          { ...intention, previewId: p.previewId, requestId: crypto.randomUUID(), confirm: 'ENREGISTRER' },
          { 'if-match': `"${c.version}"` },
        ),
        `Appréciation du risque ${code}`,
      );
      bilan.risques++;
    }
    // 4) Actions, série récurrente et liens avec les processus.
    const action = (nom: string, statut: string, echeance: string, justification = '') => ({
      kind: 'action',
      name: nom,
      data: {
        description: 'Action fictive du jeu de test.',
        status: statut,
        ownerId: null,
        startAt: null,
        dueAt: `${echeance}T09:00:00Z`,
        priority: 'normal',
        category: 'action',
        justification,
        reminderDays: 7,
        dependencies: [],
      },
    });
    const actions: Record<string, string> = {};
    for (const [cle, nom, statut, ech] of [
      ['A1', 'Revoir les comptes à privilèges', 'progress', decaler(-15)],
      ['A2', 'Activer la MFA du logiciel de dossiers', 'todo', decaler(30)],
      ['A3', 'Mettre à jour le registre des prestataires', 'todo', decaler(12)],
      ['A4', 'Planifier le test de restauration', 'progress', decaler(60)],
    ] as const) {
      const c = await exiger<{ id: string }>(
        await appel('POST', `/api/grc/${commun}/objects`, action(nom, statut, ech)),
        `Action ${cle}`,
      );
      actions[cle] = c.id;
      bilan.actions++;
    }
    // Écarts du périmètre commun : de vrais écarts de registre, que le module Audit et le tableau de bord relisent.
    for (const [nom, source, classification, type, statut, echeance, cause] of [
      [
        'Procédure de revue des accès non appliquée',
        'Interne',
        'majeure',
        'nonconformity',
        'open',
        decaler(-30),
        'Charge de travail',
      ],
      ['Documents non revus depuis deux ans', 'Interne', 'mineure', 'nonconformity', 'progress', decaler(45), ''],
      [
        'Absence de sauvegarde testée',
        'AFNOR',
        'majeure',
        'nonconformity',
        'closed',
        decaler(-200),
        'Test non planifié',
      ],
      ['Sensibilisation des nouveaux arrivants', 'Interne', '', 'observation', 'open', decaler(90), ''],
      ['Pistes d’amélioration de l’accueil téléphonique', 'Interne', '', 'opportunity', 'open', decaler(120), ''],
      ['Registre des prestataires incomplet', 'Interne', 'mineure', 'nonconformity', 'open', decaler(10), ''],
    ] as const) {
      const c = await exiger<{ id: string }>(
        await appel('POST', `/api/grc/${commun}/objects`, {
          kind: 'nonconformity',
          name: nom,
          data: { source, classification, findingType: type, dueAt: echeance, cause },
        }),
        `Écart « ${nom} »`,
      );
      // Un écart ne se crée pas clos : l'état clos du jeu de démonstration est posé directement (aucune preuve fictive à produire).
      if (statut !== 'open')
        await svc.db.k
          .updateTable('grc_objects')
          .set({ data: sql`jsonb_set(data, '{status}', ${JSON.stringify(statut)}::jsonb)` })
          .where('id', '=', c.id)
          .execute();
      bilan.ecarts++;
    }
    const serie = await exiger<{ id: string }>(
      await appel('POST', `/api/grc/${commun}/objects`, {
        kind: 'task_series',
        name: 'Revue trimestrielle des accès',
        data: {
          description: 'Revue récurrente fictive.',
          ownerId: null,
          category: 'action',
          priority: 'normal',
          refs: ['legacy:processes:PR4'],
          recurrence: {
            start: decaler(30),
            time: '09:00',
            timezone: 'Europe/Paris',
            unit: 'month',
            interval: 3,
            until: null,
            count: null,
            reminderDays: 7,
            active: true,
          },
        },
      }),
      'Série récurrente',
    );
    bilan.serie = serie.id ? 1 : 0;
    const lier = async (source: string, cible: string, note: string) => {
      await exiger(
        await appel('POST', `/api/grc/${commun}/links`, { source, target: cible, type: 'related_to', note }),
        'Lien',
      );
      bilan.liens++;
    };
    await lier(`object:${actions.A1}`, 'legacy:processes:PR4', 'Action rattachée au processus');
    await lier(`object:${actions.A2}`, 'legacy:processes:PR3', 'Action rattachée au processus');
    await lier(`object:${actions.A3}`, 'legacy:processes:PR3', 'Action rattachée au processus');
    await lier(`object:${actions.A4}`, 'legacy:processes:PR4', 'Action rattachée au processus');
    await lier(`object:${refs.R01}`, 'legacy:processes:PR4', 'Risque rattaché au processus');
    await lier(`object:${refs.R02}`, 'legacy:processes:PR3', 'Risque rattaché au processus');
    // 5) Fournisseurs : critères propres à l'organisme et deux évaluations immuables.
    const exigence = (id: string) => `requirement:${normes.iso.id}:${normes.iso.version}:${id}`;
    const critere = async (label: string, purposes: string[], requirementRefs: string[]) =>
      (
        await exiger<{ id: string }>(
          await appel('POST', '/api/suppliers/criteria', {
            label,
            description: 'Critère fictif.',
            purposes,
            requirementRefs,
            reason: 'Critère fictif du jeu de test.',
          }),
          `Critère ${label}`,
        )
      ).id;
    const c1 = await critere('Authentification multifacteur', ['evaluation', 'surveillance'], [exigence('A-8.5')]);
    const c2 = await critere('Certificat valide', ['selection', 'reevaluation'], [exigence('A-5.22')]);
    const c3 = await critere('Plan de continuité documenté', ['evaluation'], [exigence('A-5.30')]);
    bilan.criteres = 3;
    // Critères rattachés aux fournisseurs qu'ils concernent (ADR 0098) : en masse depuis un critère, puis depuis une fiche.
    const masse = async (critereId: string, fournisseurs: string[]) =>
      (
        await exiger<{ attached: string[] }>(
          await appel('POST', `/api/suppliers/criteria/${critereId}/suppliers`, { attach: fournisseurs }),
          'Rattachement des critères',
        )
      ).attached.length;
    bilan.rattachementsCriteres += await masse(c1, ['SUP-001', 'SUP-002', 'SUP-003']);
    bilan.rattachementsCriteres += await masse(c2, ['SUP-001', 'SUP-003']);
    await exiger(await appel('PUT', `/api/suppliers/SUP-001/criteria/${c3}`), 'Rattachement d’un critère');
    bilan.rattachementsCriteres++;
    const evaluation = (
      items: { criterionId: string; meets: boolean | null; result?: string }[],
      suivante: string | null,
    ) => ({
      evaluatedAt: decaler(-20),
      conclusion: 'Évaluation fictive du jeu de test.',
      nextReviewAt: suivante,
      items,
      confirm: 'ENREGISTRER',
    });
    await exiger(
      await appel(
        'POST',
        '/api/suppliers/SUP-001/evaluations',
        evaluation(
          [
            { criterionId: c1, meets: true },
            { criterionId: c2, meets: true },
            { criterionId: c3, meets: null },
          ],
          decaler(340),
        ),
      ),
      'Évaluation SUP-001',
    );
    await exiger(
      await appel(
        'POST',
        '/api/suppliers/SUP-003/evaluations',
        evaluation(
          [
            { criterionId: c1, meets: false, result: 'MFA non activée' },
            { criterionId: c2, meets: false, result: 'Certificat expiré' },
          ],
          decaler(-5),
        ),
      ),
      'Évaluation SUP-003',
    );
    bilan.evaluations = 2;
    // Matrices RACI (ADR 0113) : créées à partir du modèle, comme le bouton « Créer la matrice RACI », puis remplies. Celle
    // de l'hébergeur respecte la règle ; celle du logiciel de dossiers laisse deux activités à revoir (avertissement).
    const raci = async (fournisseur: string, lignes: Record<string, string>) => {
      const modele = matriceRaciModele();
      const cree = await exiger<{ matrice: { version: number } }>(
        await appel('PUT', `/api/suppliers/${fournisseur}/raci`, modele, { 'if-match': '"0"' }),
        `Matrice RACI ${fournisseur}`,
      );
      // Une chaîne par activité : une lettre (ou « - ») par colonne, dans l'ordre fournisseur, RSSI, DSI, Référent métier.
      const colonnes = ['fournisseur', ...modele.acteurs.map((a) => a.id)];
      const cases = Object.entries(lignes).flatMap(([activite, lettres]) =>
        [...lettres].flatMap((l, i) =>
          l === '-' ? [] : [{ activite, acteur: colonnes[i]!, lettre: l as LettreRaci }],
        ),
      );
      await exiger(
        await appel(
          'PUT',
          `/api/suppliers/${fournisseur}/raci`,
          { ...modele, cases },
          { 'if-match': `"${cree.matrice.version}"` },
        ),
        `Matrice RACI ${fournisseur} remplie`,
      );
      bilan.matricesRaci++;
    };
    await raci('SUP-001', {
      correctifs: 'RAIC',
      sauvegardes: 'RCAI',
      acces: 'RACI',
      supervision: 'RIAI',
      incidents: 'RACI',
      changements: 'RACC',
      reversibilite: 'RACC',
    });
    await raci('SUP-003', {
      correctifs: 'RCAI',
      sauvegardes: 'R-AI',
      acces: 'CAAR',
      supervision: 'R-I-',
      incidents: 'RACI',
      changements: 'RCAC',
      reversibilite: 'RACC',
    });
    // 6) Décision de la revue de direction précédente : crée une action suivie (entrée 9.3.2 a de la revue suivante).
    const revue = await exiger<{ version: number }>(
      await appel('GET', `/api/grc/${commun}/pilotage/legacy/reviews/R1`),
      'Lecture de la revue',
    );
    await exiger(
      await appel(
        'POST',
        `/api/grc/${commun}/pilotage/decisions`,
        {
          ref: 'legacy:reviews:R1',
          decision: {
            operation: 'action_create',
            requestId: crypto.randomUUID(),
            note: 'Décision fictive de la revue : renforcer la revue des accès.',
            date: decaler(-200),
            result: 'completed',
            refs: [],
            step: '',
            createFinding: false,
            createAction: true,
            until: '',
            confirm: 'ENREGISTRER',
          },
        },
        { 'if-match': `"${revue.version}"` },
      ),
      'Décision de la revue',
    );
    bilan.actions++;
    // 7) Couverture ISO 27001 / HDS, déclaration d'applicabilité et étude EBIOS RM complète.
    const ctx = { appel, exiger, commun, decaler, methodeId };
    const couv = await couvertureEtDda(ctx, normes);
    const ebios = await etudeEbios(ctx);
    bilan.normes = {
      referentiels: [normes.iso.identifier, normes.hds.identifier],
      ...couv,
      ...ebios,
    };
    // 7 bis) Vue « Scénarios » de la carte des risques : seconde étude, datée, au mode opératoire structuré (ADR 0118).
    bilan.scenariosEbios = await etudeScenariosEbios(ctx, svc, u.id);
    // 8) Modules annexes : incidents, cellule de crise.
    bilan.annexes = await modulesAnnexes({ appel, exiger });
    // 9) Compléments : plans, organisation de l'audit, clausier, périmètres enfants, cartographie, RETEX, continuité…
    bilan.complements = await modulesComplements({ appel, exiger, commun, decaler });
    // 9 bis) Tâches récurrentes : l'automate génère les occurrences échues et proches (comme son passage périodique), puis
    // les résultats des occurrences passées sont enregistrés par la route publique de validation.
    await svc.grc.tasks.tick();
    bilan.recurrences = await resultatsRecurrences({ appel, exiger, commun });
    // 10) Vulnérabilités : instance Tenable fictive, inactive et sans clé, et deux synchronisations fictives rangées par le
    // chemin d'écriture de l'exécutant ; sautée si le module Vulnérabilités ou Intégrations est désactivé.
    bilan.vulnerabilites = await modulesVulnerabilites({ appel, exiger, commun }, svc, compte);
    // 11) Rubriques encore vides : machines (rôles, groupes reliés aux fournisseurs), produits surveillés, surface externe
    // (import Silène fictif), Active Directory, tendances, contacts des fournisseurs, « Qui décide quoi », documents et liens.
    bilan.rubriques = await modulesRubriques({ appel, exiger, commun, decaler }, svc, bilan.vulnerabilites);
    await svc.db.audit({ username: 'jeu-de-test' } as never, '127.0.0.1', 'jeu-de-test.loaded', commun, {
      compte,
      ...bilan,
    });
    return bilan;
  } finally {
    await svc.db.k.deleteFrom('sessions').where('id_hash', '=', hash).execute();
  }
}
