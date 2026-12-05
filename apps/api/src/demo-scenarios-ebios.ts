/* Démonstration de la vue « Scénarios » de la carte des risques (ADR 0118, lot 3) : une seconde étude EBIOS RM, entièrement
   fictive, évaluée et datée, dont les scénarios opérationnels décrivent leur mode opératoire étape par étape (Connaître,
   Rentrer, Trouver, Exploiter) avec les mesures de prévention qui coupent chaque étape et les mesures de protection qui
   jouent après l'événement redouté. Les mesures sont dans les trois états (en place, en cours, prévue) et une sans état ;
   elles ont un porteur (personne ou fonction) et une échéance, dont une reprise de l'action liée (« d'après l'action »).
   Un scénario garde sa séquence d'attaque en texte libre, un autre n'est pas apprécié, un scénario stratégique n'a pas
   encore de scénario opérationnel. Même principe que `demo-normes.ts` : tout passe par l'API publique, au nom de
   l'administrateur, avec les validations de l'interface ; les dates sont relatives au jour du chargement. Sources, parties
   prenantes, fonctions et mesures sont des exemples de démonstration, sans lien avec un établissement réel. */
import crypto from 'node:crypto';
import type { ContexteDemo } from './demo-normes.js';
import type { Services } from './services.js';

type Json = Record<string, unknown>;

export interface BilanScenariosEbios {
  /** Identifiant de l'étude (null : partie sautée, module Audit ou Pilotage désactivé). */
  etude: string | null;
  scenariosOperationnels: number;
  mesures: number;
  risques: number;
  fonctions: number;
}

/** Fonctions fictives porteuses de mesures (annuaire des responsables). */
const FONCTIONS = [
  'Responsable infrastructure',
  'Direction des soins',
  'Pôle achats',
  'Chargé de communication',
] as const;
type Fonction = (typeof FONCTIONS)[number];

/** Charge l'étude de démonstration de la vue « Scénarios ». `utilisateur` : compte administrateur qui charge le jeu. */
export async function etudeScenariosEbios(
  ctx: ContexteDemo,
  svc: Services,
  utilisateur: string,
): Promise<BilanScenariosEbios> {
  const { appel, exiger, commun, decaler, methodeId } = ctx;
  const bilan: BilanScenariosEbios = { etude: null, scenariosOperationnels: 0, mesures: 0, risques: 0, fonctions: 0 };
  const { disabled } = await svc.modules.state(true);
  if (disabled.includes('audit') || disabled.includes('pilotage')) return bilan;

  // Fonctions porteuses : reprises si elles existent déjà (la remise à vide « travail » garde l'annuaire), créées sinon.
  type FonctionDto = { id: string; name: string; archived: boolean; members: { id: string }[] };
  const existantes = await exiger<FonctionDto[]>(await appel('GET', '/api/admin/fonctions'), 'Lecture des fonctions');
  const fonctions = {} as Record<Fonction, string>;
  for (const nom of FONCTIONS) {
    const f = existantes.find((x) => !x.archived && x.name.toLowerCase() === nom.toLowerCase());
    if (f && f.members.length) fonctions[nom] = f.id;
    else if (f) {
      await exiger(
        await appel('PUT', `/api/admin/fonctions/${f.id}`, {
          name: f.name,
          description: 'Fonction fictive de démonstration.',
          members: [utilisateur],
        }),
        `Fonction « ${nom} »`,
      );
      fonctions[nom] = f.id;
    } else
      fonctions[nom] = (
        await exiger<{ id: string }>(
          await appel('POST', '/api/admin/fonctions', {
            name: nom,
            description: 'Fonction fictive de démonstration.',
            members: [utilisateur],
          }),
          `Fonction « ${nom} »`,
        )
      ).id;
    bilan.fonctions++;
  }

  const creer = async (kind: string, name: string, data: Json) =>
    (
      await exiger<{ id: string }>(
        await appel('POST', `/api/grc/${commun}/objects`, { kind, name, data }),
        `Scénarios EBIOS « ${name} »`,
      )
    ).id;
  const ref = (id: string) => `object:${id}`;
  const etude = await creer('risk_study', 'Étude EBIOS RM — services numériques de soins (démonstration)', {
    objective:
      'Décrire, scénario par scénario, le chemin d’attaque vers les services numériques de soins et les mesures qui le coupent.',
    scope:
      'Télémaintenance, portail patient, messagerie, logiciel du dossier patient et site institutionnel (fictifs).',
    participants: 'RSSI, DSI, direction des soins, pôle achats, communication (fonctions fictives).',
    startAt: decaler(-60),
    endAt: decaler(-25),
    assessedAt: decaler(-21),
    reviewAt: decaler(161),
  });
  bilan.etude = etude;
  const S = ref(etude);

  // Atelier 1 : valeurs métier, biens supports, événements redoutés.
  const vm = {
    soins: await creer('business_asset', 'Prise en charge des patients', { studyRef: S, nature: 'process' }),
    dossier: await creer('business_asset', 'Dossier patient', { studyRef: S, nature: 'information' }),
    gestion: await creer('business_asset', 'Gestion administrative', { studyRef: S, nature: 'process' }),
    image: await creer('business_asset', 'Information des patients', { studyRef: S, nature: 'information' }),
  };
  const bien = async (nom: string, type: string, valeurs: string[]) =>
    creer('support_asset', nom, { studyRef: S, assetType: type, businessAssetRefs: valeurs.map(ref) });
  const bs = {
    serveurs: await bien('Serveurs de soins', 'Système', [vm.soins, vm.dossier]),
    portail: await bien('Portail patient', 'Application', [vm.dossier]),
    messagerie: await bien('Messagerie des agents', 'Application', [vm.gestion]),
    logiciel: await bien('Logiciel du dossier patient', 'Application', [vm.dossier, vm.soins]),
    site: await bien('Site institutionnel', 'Application', [vm.image]),
    sauvegardes: await bien('Plateforme de sauvegarde', 'Système', [vm.dossier]),
  };
  const evenement = async (nom: string, valeur: string, gravite: number, consequences: string, impacts: string[]) =>
    creer('feared_event', nom, { studyRef: S, businessAssetRef: ref(valeur), gravity: gravite, consequences, impacts });
  const er = {
    arretSoins: await evenement(
      'Arrêt prolongé des soins',
      vm.soins,
      4,
      'Soins déprogrammés, patients transférés vers des établissements voisins.',
      ['D'],
    ),
    fuite: await evenement(
      'Fuite de données de santé',
      vm.dossier,
      4,
      'Atteinte à la vie privée des patients, notification de la violation, perte de confiance.',
      ['C'],
    ),
    support: await evenement(
      'Arrêt des fonctions support',
      vm.gestion,
      3,
      'Admissions et facturation saisies sur papier, retards de paiement.',
      ['D'],
    ),
    defiguration: await evenement(
      'Défiguration du site',
      vm.image,
      2,
      'Informations erronées diffusées aux patients, atteinte à l’image.',
      ['I'],
    ),
    prescriptions: await evenement(
      'Altération de prescriptions',
      vm.dossier,
      4,
      'Erreur de traitement possible, vérifications manuelles de toutes les prescriptions.',
      ['I'],
    ),
  };

  // Atelier 2 : sources de risque et objectifs visés.
  const source = async (nom: string, categorie: string, motif: string) =>
    creer('risk_source', nom, { studyRef: S, category: categorie, motive: motif });
  const rs = {
    crime: await source('Groupe cybercriminel', 'criminel organisé', 'Lucratif'),
    interne: await source('Personnel malveillant', 'interne', 'Lucratif ou vengeance'),
    hacktiviste: await source('Hacktiviste', 'idéologique', 'Notoriété'),
  };
  const couple = async (nom: string, src: string, objectif: string) =>
    creer('sr_ov', nom, {
      studyRef: S,
      sourceRef: ref(src),
      objective: objectif,
      motivation: 3,
      resources: 3,
      activity: 3,
      retained: true,
      justification: 'Couple retenu pour la démonstration.',
    });
  const cv = {
    gain: await couple('Groupe cybercriminel / gain financier', rs.crime, 'Gain financier'),
    revente: await couple('Groupe cybercriminel / revente de données', rs.crime, 'Revente de données'),
    interne: await couple('Personnel malveillant / revente de données', rs.interne, 'Revente de données'),
    image: await couple('Hacktiviste / atteinte à l’image', rs.hacktiviste, 'Atteinte à l’image'),
  };

  // Atelier 3 : parties prenantes et scénarios stratégiques.
  const partie = async (nom: string, categorie: string) =>
    creer('ecosystem_party', nom, {
      studyRef: S,
      category: categorie,
      dependency: 3,
      penetration: 3,
      maturity: 2,
      trust: 2,
    });
  const pp = {
    telemaintenance: await partie('Prestataire de télémaintenance', 'Prestataire'),
    portail: await partie('Éditeur du portail patient', 'Fournisseur'),
    messagerie: await partie('Fournisseur de messagerie', 'Fournisseur'),
    interim: await partie('Société d’intérim', 'Prestataire'),
    web: await partie('Hébergeur du site web', 'Fournisseur'),
    logiciel: await partie('Éditeur du logiciel de dossiers', 'Fournisseur'),
  };
  const strategique = async (nom: string, cpl: string, evenements: string[], parties: string[], gravite: number) =>
    creer('strategic_scenario', nom, {
      studyRef: S,
      srOvRef: ref(cpl),
      fearedEventRefs: evenements.map(ref),
      partyRefs: parties.map(ref),
      attackPath: 'Chemin d’attaque stratégique de démonstration.',
      gravity: gravite,
    });
  const ss = {
    rancon: await strategique('Rançongiciel par la télémaintenance', cv.gain, [er.arretSoins], [pp.telemaintenance], 4),
    portail: await strategique('Vol de données par le portail patient', cv.revente, [er.fuite], [pp.portail], 4),
    messagerie: await strategique(
      'Paralysie des fonctions support par la messagerie',
      cv.gain,
      [er.support],
      [pp.messagerie],
      3,
    ),
    interim: await strategique('Revente de dossiers par un intérimaire', cv.interne, [er.fuite], [pp.interim], 4),
    site: await strategique('Défiguration du site institutionnel', cv.image, [er.defiguration], [pp.web], 2),
    prescriptions: await strategique(
      'Altération de prescriptions par l’éditeur',
      cv.revente,
      [er.prescriptions],
      [pp.logiciel],
      4,
    ),
  };
  // Scénario stratégique encore sans scénario opérationnel (« mode opératoire à décrire »).
  await strategique('Saturation du portail patient', cv.image, [er.support], [pp.portail], 2);

  // Mesures de sécurité (module Audit) : état, échéance, porteur.
  type Porteur = { fonction: Fonction } | 'moi' | null;
  const mesure = async (
    nom: string,
    etat: '' | 'in_place' | 'in_progress' | 'planned',
    echeance: number | null,
    porteur: Porteur,
  ) => {
    const id = await creer('measure', nom, {
      category: '',
      implementation: 'Mesure fictive de démonstration.',
      verification: '',
      implementationState: etat,
      dueAt: echeance === null ? '' : decaler(echeance),
      ownerId: porteur === 'moi' ? utilisateur : null,
      responsable: porteur && porteur !== 'moi' ? { type: 'fonction', id: fonctions[porteur.fonction] } : null,
    });
    bilan.mesures++;
    return ref(id);
  };
  const infra = { fonction: 'Responsable infrastructure' } as const;
  const soins = { fonction: 'Direction des soins' } as const;
  const achats = { fonction: 'Pôle achats' } as const;
  const com = { fonction: 'Chargé de communication' } as const;
  const m = {
    discretion: await mesure('Discrétion sur les prestataires', 'planned', 147, com),
    mfa: await mesure('Authentification forte des accès distants', 'in_place', null, infra),
    sensibilisation: await mesure('Sensibilisation des prestataires', 'planned', 117, achats),
    cloison: await mesure('Télémaintenance cloisonnée', 'in_progress', 58, infra),
    detection: await mesure('Détection des chiffrements', 'in_place', null, 'moi'),
    sauvegardes: await mesure('Sauvegardes hors ligne', 'in_place', null, infra),
    papier: await mesure('Mode dégradé papier', 'in_place', null, soins),
    continuite: await mesure('Plan de continuité des soins', 'in_progress', 86, soins),
    exposition: await mesure('Inventaire des services exposés', 'in_place', null, infra),
    correctifs: await mesure('Correctifs du portail sous quinze jours', 'in_progress', 31, 'moi'),
    isolement: await mesure('Base des comptes patients isolée', 'planned', 203, infra),
    chiffrement: await mesure('Chiffrement de la base patients', 'in_place', null, infra),
    notification: await mesure('Procédure de notification des violations', 'planned', 98, 'moi'),
    filtrage: await mesure('Filtrage de la messagerie', 'in_place', null, infra),
    cloisonReseau: await mesure('Cloisonnement du réseau administratif', 'in_place', null, infra),
    // Sans échéance propre : l'échéance affichée est celle de l'action liée (« d'après l'action »).
    revueComptes: await mesure('Revue des comptes à la fin des missions', 'in_progress', null, achats),
    journal: await mesure('Journalisation des consultations de dossiers', 'in_place', null, 'moi'),
    // Sans état : « État non renseigné ».
    supports: await mesure('Blocage des supports amovibles', '', null, null),
    mfaSite: await mesure('Authentification forte de l’éditeur du site', 'in_place', null, com),
    supervision: await mesure('Supervision du contenu publié', 'in_place', null, com),
    restauration: await mesure('Restauration rapide du site', 'in_place', null, infra),
    immuables: await mesure('Sauvegardes immuables', 'planned', 236, infra),
    verification: await mesure('Double vérification des prescriptions', 'in_progress', 44, soins),
  };
  // Action liée ouverte : son échéance sert de repli à la mesure qui n'en a pas.
  const action = await exiger<{ id: string }>(
    await appel('POST', `/api/grc/${commun}/objects`, {
      kind: 'action',
      name: 'Désactiver les comptes des intérimaires sortis',
      data: {
        description: 'Action fictive de démonstration.',
        status: 'progress',
        ownerId: null,
        startAt: null,
        dueAt: `${decaler(24)}T09:00:00Z`,
        priority: 'normal',
        category: 'action',
        justification: '',
        reminderDays: 7,
        dependencies: [],
      },
    }),
    'Action de la revue des comptes',
  );
  await exiger(
    await appel('POST', `/api/grc/${commun}/links`, {
      source: ref(action.id),
      target: m.revueComptes,
      type: 'implements',
      note: 'Action de mise en œuvre de la mesure (démonstration).',
    }),
    'Lien action ↔ mesure',
  );

  // Atelier 4 : scénarios opérationnels, mode opératoire structuré.
  const operationnel = async (nom: string, strat: string, biens: string[], vraisemblance: number, data: Json) => {
    const id = await creer('operational_scenario', nom, {
      studyRef: S,
      strategicScenarioRef: ref(strat),
      supportAssetRefs: biens.map(ref),
      likelihood: vraisemblance,
      ...data,
    });
    bilan.scenariosOperationnels++;
    return id;
  };
  const so = {
    rancon: await operationnel('Rançongiciel par la télémaintenance', ss.rancon, [bs.serveurs], 4, {
      attackSequence: 'Repérage du prestataire, hameçonnage d’un technicien, rebond puis chiffrement des serveurs.',
      knowStep: 'Repérage du prestataire',
      knowMeasureRefs: [m.discretion],
      enterStep: 'Hameçonnage d’un technicien',
      enterMeasureRefs: [m.mfa, m.sensibilisation],
      findStep: 'Rebond par la télémaintenance',
      findMeasureRefs: [m.cloison],
      exploitStep: 'Chiffrement des serveurs',
      exploitMeasureRefs: [m.detection],
      protectionMeasureRefs: [m.sauvegardes, m.papier, m.continuite],
    }),
    portail: await operationnel('Exploitation d’une faille du portail patient', ss.portail, [bs.portail], 3, {
      knowStep: 'Recensement des services exposés',
      knowMeasureRefs: [m.exposition],
      enterStep: 'Faille non corrigée du portail',
      enterMeasureRefs: [m.correctifs],
      findStep: 'Accès à la base des comptes patients',
      findMeasureRefs: [m.isolement],
      exploitStep: 'Extraction de dossiers',
      exploitMeasureRefs: [m.chiffrement],
      protectionMeasureRefs: [m.notification],
    }),
    messagerie: await operationnel('Compromission de la messagerie des agents', ss.messagerie, [bs.messagerie], 3, {
      knowStep: 'Collecte d’adresses publiques',
      knowMeasureRefs: [],
      enterStep: 'Hameçonnage ciblé des agents',
      enterMeasureRefs: [m.filtrage, m.mfa],
      findStep: 'Rebond vers les partages administratifs',
      findMeasureRefs: [m.cloisonReseau],
      exploitStep: 'Chiffrement des postes administratifs',
      exploitMeasureRefs: [m.detection],
      protectionMeasureRefs: [m.sauvegardes],
    }),
    interim: await operationnel(
      'Extraction de dossiers par un intérimaire',
      ss.interim,
      [bs.logiciel, bs.serveurs],
      2,
      {
        knowStep: 'Accès légitime au logiciel du dossier patient',
        enterStep: 'Compte resté actif après la fin de mission',
        enterMeasureRefs: [m.revueComptes],
        findStep: 'Recherche de dossiers sans lien de soin',
        findMeasureRefs: [m.journal],
        exploitStep: 'Copie sur un support amovible',
        exploitMeasureRefs: [m.supports],
        protectionMeasureRefs: [m.notification],
      },
    ),
    site: await operationnel('Défiguration du site institutionnel', ss.site, [bs.site], 3, {
      knowStep: 'Repérage du gestionnaire de contenu',
      enterStep: 'Mot de passe faible de l’éditeur du site',
      enterMeasureRefs: [m.mfaSite],
      exploitStep: 'Publication de faux messages',
      exploitMeasureRefs: [m.supervision],
      protectionMeasureRefs: [m.restauration],
    }),
    // Séquence d'attaque en texte libre, sans étapes structurées.
    prescriptions: await operationnel(
      'Altération de prescriptions par un compte de l’éditeur',
      ss.prescriptions,
      [bs.logiciel],
      3,
      {
        attackSequence:
          '1. Compromission du poste d’un développeur de l’éditeur. 2. Connexion par le canal de support. 3. Modification de prescriptions dans la base.',
        protectionMeasureRefs: [m.verification],
      },
    ),
    // Non apprécié : aucun risque lié.
    sauvegardes: await operationnel('Sabotage des sauvegardes avant chiffrement', ss.rancon, [bs.sauvegardes], 2, {
      knowStep: 'Repérage de la plateforme de sauvegarde',
      knowMeasureRefs: [m.discretion],
      enterStep: 'Vol d’identifiants d’administration',
      enterMeasureRefs: [m.mfa],
      exploitStep: 'Suppression des sauvegardes',
      exploitMeasureRefs: [m.immuables],
      protectionMeasureRefs: [m.papier],
    }),
  };

  // Atelier 5 : risques appréciés (méthode publiée), niveau brut et résiduel.
  const cotation = (gravite: number, vraisemblance: number) => ({
    dimensions: { severity: `impact_${gravite}` },
    likelihood: `likelihood_${vraisemblance}`,
    level: null,
    inputs: {},
  });
  const risque = async (
    code: string,
    nom: string,
    scenario: string,
    brut: [number, number],
    residuel: [number, number],
  ) => {
    const c = await exiger<{ id: string; version: number }>(
      await appel('POST', `/api/grc/${commun}/objects`, {
        kind: 'risk',
        name: nom,
        data: {
          description: 'Risque issu de l’étude de démonstration des scénarios EBIOS RM.',
          code,
          ownerId: null,
          methodId: methodeId,
          methodVersion: 1,
          domain: 'SSI',
          entity: 'Établissement de santé fictif',
          scope: 'Services numériques de soins',
          strategy: 'reduce',
          acceptanceReason: '',
          reviewAt: decaler(161),
          stages: {},
          studyRef: S,
          scenarioRef: ref(scenario),
        },
      }),
      `Risque ${code}`,
    );
    const intention = {
      ratings: { gross: cotation(...brut), residual: cotation(...residuel) },
      rationale: 'Appréciation de démonstration issue de l’étude des scénarios (valeurs fictives).',
      decision: 'draft',
    };
    const p = await exiger<{ previewId: string }>(
      await appel('POST', `/api/grc/${commun}/risks/${c.id}/preview`, intention),
      `Simulation du risque ${code}`,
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
  };
  await risque('SC-01', 'Arrêt des soins par rançongiciel via la télémaintenance', so.rancon, [4, 4], [4, 3]);
  await risque('SC-02', 'Fuite de dossiers par le portail patient', so.portail, [4, 3], [3, 3]);
  await risque('SC-03', 'Paralysie des fonctions support par la messagerie', so.messagerie, [3, 3], [2, 1]);
  await risque('SC-04', 'Revente de dossiers par un intérimaire', so.interim, [4, 2], [3, 2]);
  await risque('SC-05', 'Défiguration du site institutionnel', so.site, [2, 3], [2, 1]);
  await risque('SC-06', 'Altération de prescriptions', so.prescriptions, [4, 3], [4, 2]);
  void so.sauvegardes;
  return bilan;
}
