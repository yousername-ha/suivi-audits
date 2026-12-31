/* Démonstration, rubriques complétées le 15/12/2026 (demande du RSSI : « il manque [des données de test] dans pas mal de
   rubriques, notamment vulnérabilité, machine »). Après le jeu historique et les synchronisations Tenable fictives
   (demo-vulnerabilites.ts), cette partie remplit les rubriques restées vides :
   - Vulnérabilités, si les modules Vulnérabilités et Intégrations sont actifs et que les machines fictives sont chargées :
     rôle des serveurs (zones « front », « back », « base de données » du parc), groupes de machines reliés aux fournisseurs
     du registre, produits surveillés reliés à leurs machines, surface externe par un import Silène fictif en deux rapports
     (instance « silene-fichier » sans adresse, sans clé ni flux, reliée au pilotage commun), deux imports fictifs du rapport
     de l'Active Directory, puis délais évalués et instantanés des tendances (huit semaines, comme le passage quotidien) ;
   - Fournisseurs : contacts fictifs (aucun logo : facultatif) ;
   - Rôles et responsabilités : matrice « Qui décide quoi » du pilotage commun ;
   - Documents et liens : trois documents texte et trois liens fictifs.
   Toutes les écritures passent par l'API publique (mêmes validations que l'interface), au nom du compte qui charge ; seules
   les lectures d'identifiants de machines et le passage des automates (délais, instantanés) passent par les services
   (un instantané d'un jour de la démonstration déjà pris sur l'instance vide est effacé puis repris). Les
   dépôts de documents dépendent de l'antivirus quand il est exigé : un refus y est compté en avertissement, sans arrêter
   le chargement. Données entièrement fictives : adresses de 192.0.2.0/24, 198.51.100.0/24 et 203.0.113.0/24, noms en
   example.org et exemple.invalid, comptes « compte-fictif-NN », aucune donnée réelle d'un établissement. */
import { refFournisseur } from '@suivi/shared';
import { sql } from 'kysely';
import type { ContexteDemo } from './demo-normes.js';
import type { BilanVulnerabilites } from './demo-vulnerabilites.js';
import type { Services } from './services.js';
import { aujourdhui } from './vulnerabilites/suivi.js';

type Contexte = Pick<ContexteDemo, 'appel' | 'exiger' | 'commun' | 'decaler'>;

export interface BilanRubriques {
  rolesMachines: number;
  groupesMachines: number;
  produits: number;
  liensProduitsMachines: number;
  hotesSilene: number;
  constatsSilene: number;
  importsAd: number;
  instantanes: number;
  contactsFournisseurs: number;
  decisionsRaci: number;
  documents: number;
  liens: number;
  avertissements: string[];
}

const JOUR = 86400e3;
const dateIlYa = (jours: number) => new Date(Date.now() - jours * JOUR).toISOString().slice(0, 10);
const nomMachine = (code: string) => `${code}.exemple.invalid`;

/* ------------------------------------------------------------------ Machines : rôles et groupes */
/** Rôle des serveurs dans le parc (front : exposé ; back : applicatif ; bdd : base de données). */
const ROLES: Record<string, 'front' | 'back' | 'bdd'> = {
  'dpi-web-01': 'front',
  'mail-relais-01': 'front',
  'cs-portail-01': 'front',
  'vpn-01': 'front',
  'fw-ext-01': 'front',
  'dpi-app-01': 'back',
  'dpi-app-02': 'back',
  'ad-dc-01': 'back',
  'ad-dc-02': 'back',
  'mail-01': 'back',
  'fichiers-01': 'back',
  'sauv-01': 'back',
  'sauv-02': 'back',
  'cs-srv-01': 'back',
  'ssr-srv-01': 'back',
  'dpi-bdd-01': 'bdd',
};

const GROUPES: { nom: string; description: string; fournisseur: string | null; machines: string[] }[] = [
  {
    nom: 'Dossier patient informatisé (fictif)',
    description: 'Serveurs web, d’application et de base de données du logiciel de dossiers fictif.',
    fournisseur: 'SUP-003',
    machines: ['dpi-web-01', 'dpi-app-01', 'dpi-app-02', 'dpi-bdd-01'],
  },
  {
    nom: 'Hébergement et sauvegardes (fictif)',
    description: 'Serveurs de sauvegarde et de fichiers exploités avec l’hébergeur fictif.',
    fournisseur: 'SUP-001',
    machines: ['sauv-01', 'sauv-02', 'fichiers-01'],
  },
  {
    nom: 'Messagerie (fictive)',
    description: 'Serveur de messagerie et relais exposé de la messagerie collaborative fictive.',
    fournisseur: 'SUP-002',
    machines: ['mail-01', 'mail-relais-01'],
  },
  {
    nom: 'Équipements biomédicaux (fictifs)',
    description: 'Équipements maintenus par le prestataire de maintenance fictif ; systèmes embarqués ou anciens.',
    fournisseur: 'SUP-004',
    machines: ['bio-perfusion-01', 'bio-imagerie-01', 'bio-labo-01', 'ssr-bio-01'],
  },
  {
    nom: 'Annuaire et accès distants (fictifs)',
    description: 'Contrôleurs de domaine, passerelle VPN et pare-feu, sans fournisseur rattaché.',
    fournisseur: null,
    machines: ['ad-dc-01', 'ad-dc-02', 'vpn-01', 'fw-ext-01', 'fw-int-01'],
  },
];

/* ------------------------------------------------------------------ Produits surveillés */
const cpe = (editeur: string, produit: string, version: string) =>
  `cpe:2.3:a:${editeur}:${produit}:${version}:*:*:*:*:*:*:*`;
const PRODUITS: {
  editeur: string;
  nom: string;
  version: string;
  cpe: string | null;
  famille: 'systemes' | 'reseau' | 'messagerie' | 'applications_metier' | 'postes_de_travail' | 'web';
  criticite: 'faible' | 'moyenne' | 'elevee';
  fournisseur: string | null;
  machines: string[];
}[] = [
  {
    editeur: 'Éditeur fictif de dossiers',
    nom: 'Dossier patient fictif',
    version: '4.2',
    cpe: cpe('editeur_fictif', 'dossier_patient_fictif', '4.2'),
    famille: 'applications_metier',
    criticite: 'elevee',
    fournisseur: 'SUP-003',
    machines: ['dpi-app-01', 'dpi-app-02', 'dpi-web-01'],
  },
  {
    editeur: 'Éditeur fictif de bases',
    nom: 'Base de données fictive',
    version: '15.3',
    cpe: cpe('editeur_fictif_bases', 'base_fictive', '15.3'),
    famille: 'systemes',
    criticite: 'elevee',
    fournisseur: null,
    machines: ['dpi-bdd-01'],
  },
  {
    editeur: 'Éditeur fictif de messagerie',
    nom: 'Serveur de messagerie fictif',
    version: '2019 CU12',
    cpe: null,
    famille: 'messagerie',
    criticite: 'moyenne',
    fournisseur: 'SUP-002',
    machines: ['mail-01', 'mail-relais-01'],
  },
  {
    editeur: 'Constructeur fictif de pare-feu',
    nom: 'Système de pare-feu fictif',
    version: '7.4.1',
    cpe: null,
    famille: 'reseau',
    criticite: 'elevee',
    fournisseur: null,
    machines: ['fw-ext-01', 'fw-int-01', 'vpn-01'],
  },
  {
    editeur: 'Éditeur fictif de sauvegarde',
    nom: 'Logiciel de sauvegarde fictif',
    version: '12.1',
    cpe: null,
    famille: 'systemes',
    criticite: 'moyenne',
    fournisseur: 'SUP-001',
    machines: ['sauv-01', 'sauv-02'],
  },
  {
    editeur: 'Éditeur fictif de navigateurs',
    nom: 'Navigateur web fictif',
    version: '128.0',
    cpe: null,
    famille: 'postes_de_travail',
    criticite: 'faible',
    fournisseur: null,
    machines: ['accueil-pc-01', 'accueil-pc-02', 'soins-pc-01', 'soins-pc-02'],
  },
];

/* ------------------------------------------------------------------ Surface externe (Silène fictif) */
const NOM_SILENE_DEMO = 'Silène (démonstration)';
const ECARTS_SILENE = {
  hotesInvalides: 0,
  hotesAuDela: 0,
  nomsInvalides: 0,
  portsInvalides: 0,
  portsAuDela: 0,
  produitsInvalides: 0,
  controlesInvalides: 0,
  constatsInvalides: 0,
  constatsSansControle: 0,
  constatsAuDela: 0,
  lignesInvalides: 0,
  lignesAuDela: 0,
  perimetreInvalide: 0,
  valeursInvalides: 0,
  textesRaccourcis: 0,
};
type Port = { port: number; protocole: 'tcp' | 'udp'; service: string | null; produit: string | null; tunnel: null };
const port = (n: number, service: string, produit: string | null = null): Port => ({
  port: n,
  protocole: 'tcp',
  service,
  produit,
  tunnel: null,
});
const HOTES_SILENE = [
  {
    adresse: '198.51.100.10',
    noms: ['dossiers.example.org'],
    ports: [port(443, 'https', 'Serveur web fictif'), port(80, 'http', 'Serveur web fictif')],
    controles: ['OpenPort', 'HttpVersion'],
  },
  {
    adresse: '198.51.100.25',
    noms: ['messagerie.example.org'],
    ports: [port(25, 'smtp', 'Relais de messagerie fictif'), port(443, 'https', 'Webmail fictif')],
    controles: ['OpenPort', 'Owa'],
  },
  {
    adresse: '198.51.100.5',
    noms: ['acces-distant.example.org'],
    ports: [port(443, 'https', 'Passerelle VPN fictive'), port(8443, 'https', 'Administration fictive')],
    controles: ['RemoteAccess', 'InterfacesAdmin'],
  },
  {
    adresse: '198.51.100.1',
    noms: [],
    ports: [port(22, 'ssh', 'Serveur SSH fictif')],
    controles: ['OpenPort', 'UnknownSshServer'],
  },
  {
    adresse: '198.51.100.60',
    noms: ['consultations.example.org'],
    ports: [port(443, 'https', 'Portail fictif de rendez-vous')],
    controles: ['OpenPort', 'SelfSignedCertificate'],
  },
  {
    adresse: '203.0.113.20',
    noms: ['www.example.org'],
    ports: [port(443, 'https', 'Site vitrine fictif'), port(80, 'http', 'Site vitrine fictif')],
    controles: ['OpenPort'],
  },
  {
    adresse: '203.0.113.45',
    noms: ['ancien-extranet.example.org'],
    ports: [port(80, 'http', 'Serveur web ancien fictif'), port(21, 'ftp', 'Serveur FTP fictif')],
    controles: ['OpenPort', 'HttpVersion', 'SharedFile'],
  },
];
/** Constats fictifs : identifiant, contrôle, classe (sens non connu à la date du lot SI1 : affichée « classe N »), hôtes. */
const CONSTATS_SILENE: { id: string; controle: string; classe: number; points: number; hotes: string[] }[] = [
  { id: 'demo-silene-0001', controle: 'InterfacesAdmin', classe: 3, points: 20, hotes: ['198.51.100.5'] },
  { id: 'demo-silene-0002', controle: 'SelfSignedCertificate', classe: 2, points: 8, hotes: ['198.51.100.60'] },
  { id: 'demo-silene-0003', controle: 'HttpVersion', classe: 2, points: 6, hotes: ['198.51.100.10', '203.0.113.45'] },
  { id: 'demo-silene-0004', controle: 'SharedFile', classe: 3, points: 15, hotes: ['203.0.113.45'] },
  { id: 'demo-silene-0005', controle: 'UnknownSshServer', classe: 1, points: 4, hotes: ['198.51.100.1'] },
  { id: 'demo-silene-0006', controle: 'Owa', classe: 1, points: 3, hotes: ['198.51.100.25'] },
];

function rapportSilene(ancien: boolean) {
  // Premier rapport il y a cinq semaines (l'ancien extranet est exposé) ; second il y a une semaine, l'extranet retiré.
  const hotes = HOTES_SILENE.filter((h) => ancien || h.adresse !== '203.0.113.45');
  const constats = CONSTATS_SILENE.map((c) => ({
    ...c,
    hotes: c.hotes.filter((h) => hotes.some((x) => x.adresse === h)),
  }))
    .filter((c) => c.hotes.length > 0)
    .filter((c) => ancien || c.id !== 'demo-silene-0002');
  const date = dateIlYa(ancien ? 35 : 7);
  const lot = {
    hotes: hotes.map((h) => ({
      adresse: h.adresse,
      noms: h.noms.map((nom) => ({ nom, type: 'A' as const })),
      ports: h.ports,
      portsOuverts: h.ports.length,
      produits: [],
      controles: h.controles,
    })),
    constats: constats.map((c) => ({
      identifiant: c.id,
      controle: c.controle,
      classe: c.classe,
      points: c.points,
      note: null,
      hotes: c.hotes,
      lignes: c.hotes.map((hote) => {
        const p = HOTES_SILENE.find((h) => h.adresse === hote)!.ports[0]!;
        return {
          hote,
          port: p.port,
          protocole: p.protocole,
          service: p.service,
          produit: p.produit,
          nomHote: null,
          type: null,
          echeance: null,
        };
      }),
    })),
  };
  const debut = {
    rapport: {
      date,
      debut: `${date}T06:00:00`,
      fin: `${date}T07:30:00`,
      note: ancien ? 11.5 : 14,
      noteReseau: ancien ? 10 : 13.5,
      vulnreco: ancien ? 3 : 2,
      warning: ancien ? 2 : 1,
      info: 2,
      ok: ancien ? 28 : 33,
    },
    perimetre: { domaines: ['example.org'], plages: ['198.51.100.0/24', '203.0.113.0/24'] },
    hotes: lot.hotes.length,
    constats: lot.constats.length,
    ecartes: ECARTS_SILENE,
  };
  return { debut, lot };
}

/* ------------------------------------------------------------------ Active Directory */
const ECARTS_AD = {
  nomsAuDela: 0,
  nomsIllisibles: 0,
  identifiantsSeuls: 0,
  nomsRaccourcis: 0,
  nomsEnDouble: 0,
  titresRaccourcis: 0,
};
type NomAd = { nom: string; nature: 'utilisateur' | 'groupe' | 'ordinateur' | 'gpo' | 'service' };
const pointAd = (
  identifiant: string,
  type: 1 | 2 | 3,
  niveau: number,
  titre: string,
  noms: NomAd[],
  objets?: number,
) => ({
  identifiant,
  reference: identifiant.replace(/^[a-z]+[1-5]_/, ''),
  type,
  niveau,
  titre,
  objets: objets ?? noms.length,
  noms,
});
const u = (n: number): NomAd => ({ nom: `compte-fictif-${String(n).padStart(2, '0')}`, nature: 'utilisateur' });
function importAd(ancien: boolean) {
  const points = [
    pointAd(
      'vuln1_demo_admins_nombreux',
      3,
      1,
      'Trop de comptes membres des groupes d’administration (fictif)',
      ancien ? [u(1), u(2), u(3), u(4)] : [u(1), u(2)],
    ),
    pointAd(
      'vuln2_demo_mdp_sans_expiration',
      3,
      2,
      'Comptes à privilèges dont le mot de passe n’expire jamais (fictif)',
      [u(1), { nom: 'svc-sauvegarde-fictif', nature: 'service' }],
    ),
    pointAd(
      'warn3_demo_comptes_inactifs',
      2,
      3,
      'Comptes inactifs depuis plus d’un an (fictif)',
      [u(5), u(6), u(7)],
      12,
    ),
    pointAd('info4_demo_gpo_non_liees', 1, 4, 'Stratégies de groupe non liées (fictif)', [
      { nom: 'gpo-fictive-ancienne', nature: 'gpo' },
    ]),
    ...(ancien
      ? [
          pointAd('warn2_demo_postes_obsoletes', 2, 2, 'Ordinateurs au système obsolète (fictif)', [
            { nom: 'bio-imagerie-01$', nature: 'ordinateur' },
          ]),
        ]
      : []),
  ];
  return {
    rapport: {
      date: dateIlYa(ancien ? 60 : 10),
      note: ancien ? 2 : 3,
      progression: [
        { niveau: 1, conformes: ancien ? 18 : 20, total: 21, pourcentage: null },
        { niveau: 2, conformes: ancien ? 14 : 17, total: 22, pourcentage: null },
        { niveau: 3, conformes: 15, total: 20, pourcentage: null },
        { niveau: 4, conformes: null, total: null, pourcentage: 55.5 },
      ],
      conformes: ancien ? 47 : 52,
    },
    points,
    ecartes: ECARTS_AD,
  };
}

/* ------------------------------------------------------------------ Fournisseurs, RACI, documents */
const CONTACTS: Record<string, Record<string, string>[]> = {
  'SUP-001': [
    {
      type: 'technique',
      nom: 'Exploitation',
      prenom: '',
      role: 'Centre de services (fictif)',
      email: 'support@exemple.invalid',
      telephone: '+33 1 00 00 00 01',
    },
    {
      type: 'securite',
      nom: 'Fictif',
      prenom: 'Camille',
      role: 'Responsable sécurité (fictif)',
      email: 'securite@exemple.invalid',
      telephone: '',
    },
    {
      type: 'commercial',
      nom: 'Exemple',
      prenom: 'Dominique',
      role: 'Chargé de compte (fictif)',
      email: 'commercial@exemple.invalid',
      telephone: '+33 1 00 00 00 02',
    },
  ],
  'SUP-002': [
    {
      type: 'technique',
      nom: 'Support messagerie',
      prenom: '',
      role: '',
      email: 'support-messagerie@exemple.invalid',
      telephone: '',
    },
  ],
  'SUP-003': [
    {
      type: 'technique',
      nom: 'Fictif',
      prenom: 'Alex',
      role: 'Chef de projet éditeur (fictif)',
      email: 'projet-dossiers@exemple.invalid',
      telephone: '+33 1 00 00 00 03',
    },
    {
      type: 'contractuel',
      nom: 'Service contrats',
      prenom: '',
      role: '',
      email: 'contrats@exemple.invalid',
      telephone: '',
    },
  ],
  'SUP-004': [
    {
      type: 'technique',
      nom: 'Astreinte maintenance',
      prenom: '',
      role: 'Astreinte biomédicale (fictive)',
      email: '',
      telephone: '+33 1 00 00 00 04',
    },
  ],
};

const DECISIONS_RACI = [
  { id: 'budget-securite', libelle: 'Valider le budget annuel de la sécurité' },
  { id: 'acceptation-risques', libelle: 'Accepter un risque résiduel' },
  { id: 'derogations', libelle: 'Accorder une dérogation à la politique' },
  { id: 'crise', libelle: 'Déclencher la cellule de crise' },
  { id: 'correctifs-urgents', libelle: 'Appliquer un correctif urgent hors fenêtre' },
];
/** Lettres par décision, dans l'ordre des rôles du registre commun (Direction, Responsable qualité, RSI), lu à la volée. */
const LETTRES_RACI: Record<string, Record<string, 'R' | 'A' | 'C' | 'I'>> = {
  'budget-securite': { Direction: 'A', 'Responsable qualité': 'C', RSI: 'R' },
  'acceptation-risques': { Direction: 'A', 'Responsable qualité': 'I', RSI: 'R' },
  derogations: { Direction: 'I', 'Responsable qualité': 'C', RSI: 'A' },
  crise: { Direction: 'A', 'Responsable qualité': 'I', RSI: 'R' },
  'correctifs-urgents': { Direction: 'I', RSI: 'A' },
};

const DOCUMENTS = [
  {
    fichier: 'politique-securite-fictive.txt',
    titre: 'Politique de sécurité de l’information (fictive)',
    categorie: 'Politiques',
    etiquettes: ['politique', 'démonstration'],
    classification: 'interne',
    texte:
      'Politique de sécurité de l’information de l’établissement de santé fictif.\nDocument de démonstration, sans valeur.\n',
  },
  {
    fichier: 'charte-informatique-fictive.txt',
    titre: 'Charte d’utilisation du système d’information (fictive)',
    categorie: 'Chartes',
    etiquettes: ['charte', 'démonstration'],
    classification: 'interne',
    texte: 'Charte informatique fictive : règles d’usage des postes, de la messagerie et des accès distants.\n',
  },
  {
    fichier: 'proces-verbal-revue-fictif.txt',
    titre: 'Procès-verbal de la revue de direction (fictif)',
    categorie: 'Comptes rendus',
    etiquettes: ['revue', 'démonstration'],
    classification: 'restreint',
    texte: 'Procès-verbal fictif de la revue de direction du premier semestre.\n',
  },
];
const LIENS = [
  { title: 'Intranet qualité (fictif)', url: 'https://qualite.example.org/', category: 'Intranet' },
  { title: 'Portail de l’hébergeur (fictif)', url: 'https://hebergeur.example.org/portail', category: 'Fournisseurs' },
  {
    title: 'Procédure de gestion des incidents (fictive)',
    url: 'https://www.example.org/incidents',
    category: 'Procédures',
  },
];

/** Charge les rubriques complétées. */
export async function modulesRubriques(
  { appel, exiger, commun }: Contexte,
  svc: Services,
  vulnerabilites: BilanVulnerabilites | null,
): Promise<BilanRubriques> {
  const bilan: BilanRubriques = {
    rolesMachines: 0,
    groupesMachines: 0,
    produits: 0,
    liensProduitsMachines: 0,
    hotesSilene: 0,
    constatsSilene: 0,
    importsAd: 0,
    instantanes: 0,
    contactsFournisseurs: 0,
    decisionsRaci: 0,
    documents: 0,
    liens: 0,
    avertissements: [],
  };
  const ifMatch = (v: number) => ({ 'if-match': `"${v}"` });

  /* ---------------------------------------------------------------- Vulnérabilités */
  if (vulnerabilites?.instance) {
    const lignes = await svc.db.k
      .selectFrom('vulnerabilites_machines')
      .select(['id', 'nom'])
      .where('integration_id', '=', vulnerabilites.instance)
      .execute();
    const machine = new Map(lignes.map((l) => [l.nom ?? '', l.id]));
    const ids = (codes: string[]) => codes.map((c) => machine.get(nomMachine(c))).filter((x): x is string => !!x);

    // Rôles des serveurs (If-Match : version lue).
    for (const [code, role] of Object.entries(ROLES)) {
      const id = machine.get(nomMachine(code));
      if (!id) continue;
      const m = await exiger<{ version: number }>(
        await appel('GET', `/api/vulnerabilites/machines/${id}`),
        `Machine ${code}`,
      );
      await exiger(
        await appel('PATCH', `/api/vulnerabilites/machines/${id}`, { role }, ifMatch(m.version)),
        `Rôle de la machine ${code}`,
      );
      bilan.rolesMachines++;
    }

    // Groupes de machines (nom unique : un groupe déjà présent n'est pas recréé).
    const groupes = await exiger<{ nom: string }[]>(await appel('GET', '/api/vulnerabilites/groupes'), 'Groupes');
    for (const g of GROUPES) {
      if (groupes.some((x) => x.nom.toLowerCase() === g.nom.toLowerCase())) continue;
      await exiger(
        await appel('POST', '/api/vulnerabilites/groupes', {
          nom: g.nom,
          description: g.description,
          fournisseurRef: g.fournisseur ? refFournisseur(g.fournisseur) : null,
          machineIds: ids(g.machines),
        }),
        `Groupe « ${g.nom} »`,
      );
      bilan.groupesMachines++;
    }

    // Produits surveillés, reliés à leurs machines.
    for (const p of PRODUITS) {
      const cree = await exiger<{ id: string; version: number }>(
        await appel('POST', '/api/vulnerabilites/produits', {
          fournisseurId: p.fournisseur,
          editeur: p.editeur,
          nom: p.nom,
          versionProduit: p.version,
          cpe: p.cpe,
          famille: p.famille,
          criticite: p.criticite,
        }),
        `Produit « ${p.nom} »`,
      );
      bilan.produits++;
      let version = cree.version;
      for (const m of ids(p.machines)) {
        const r = await exiger<{ version: number }>(
          await appel('POST', `/api/vulnerabilites/produits/${cree.id}/machines`, { machineId: m }, ifMatch(version)),
          `Machine du produit « ${p.nom} »`,
        );
        version = r.version;
        bilan.liensProduitsMachines++;
      }
    }

    // Surface externe : instance Silène fictive (aucune adresse, aucune clé, aucun flux), reprise si elle existe déjà (la
    // remise à vide « travail » garde les intégrations), reliée au pilotage commun, puis deux rapports successifs.
    type Instance = { id: string; type: string; nom: string; actif: boolean; version: number };
    const instances = await exiger<Instance[]>(await appel('GET', '/api/integrations/instances'), 'Intégrations');
    let silene =
      instances.find((i) => i.type === 'silene-fichier' && i.nom === NOM_SILENE_DEMO) ??
      (await exiger<Instance>(
        await appel('POST', '/api/integrations/instances', {
          type: 'silene-fichier',
          nom: NOM_SILENE_DEMO,
          configuration: {},
        }),
        'Instance Silène de démonstration',
      ));
    if (!silene.actif)
      silene = await exiger<Instance>(
        await appel(
          'PUT',
          `/api/integrations/instances/${silene.id}/activation`,
          { actif: true },
          ifMatch(silene.version),
        ),
        'Activation de l’instance Silène',
      );
    const liaisons = await exiger<{ integrationId: string; perimetreId: string | null; version: number }[]>(
      await appel('GET', '/api/vulnerabilites/surface/silene/perimetres'),
      'Périmètres Silène',
    );
    const liaison = liaisons.find((l) => l.integrationId === silene.id);
    if (!liaison?.perimetreId)
      await exiger(
        await appel(
          'PUT',
          `/api/vulnerabilites/surface/silene/perimetres/${silene.id}`,
          { perimetreId: commun },
          ifMatch(liaison?.version ?? 0),
        ),
        'Liaison de l’instance Silène au périmètre',
      );
    for (const ancien of [true, false]) {
      const { debut, lot } = rapportSilene(ancien);
      const d = await exiger<{ id: string }>(
        await appel('POST', `/api/integrations/instances/${silene.id}/silene/imports`, debut),
        'Début de l’import Silène',
      );
      await exiger(
        await appel('POST', `/api/integrations/instances/${silene.id}/silene/imports/${d.id}/lots`, lot),
        'Lot de l’import Silène',
      );
      await exiger(
        await appel('POST', `/api/integrations/instances/${silene.id}/silene/imports/${d.id}/fin`, {}),
        'Fin de l’import Silène',
      );
      if (!ancien) {
        bilan.hotesSilene = lot.hotes.length;
        bilan.constatsSilene = lot.constats.length;
      }
    }

    // Active Directory : deux imports fictifs (le second montre des points corrigés et une note en progrès).
    for (const ancien of [true, false]) {
      await exiger(await appel('POST', '/api/vulnerabilites/annuaire/imports', importAd(ancien)), 'Import AD');
      bilan.importsAd++;
    }

    // Délais et dépassements, puis instantanés des tendances : huit semaines, comme le passage quotidien de l'automate
    // (chaque instantané mesure la situation à sa date). Un instantané de ces jours déjà pris (le passage de l'automate,
    // entre un « Tout effacer » et le chargement, prend celui du jour sur une instance vide) est repris après le chargement :
    // seuls les jours de la démonstration sont touchés.
    await svc.vulnerabilites.delais.evaluer();
    for (let semaine = 8; semaine >= 0; semaine--) {
      const date = new Date(Date.now() - semaine * 7 * JOUR);
      let r = await svc.vulnerabilites.tendances.prendre(date);
      if (r === 'deja') {
        await svc.db.k
          .deleteFrom('vulnerabilites_instantanes')
          .where(sql<boolean>`jour = ${aujourdhui(date)}::date`)
          .execute();
        r = await svc.vulnerabilites.tendances.prendre(date);
      }
      if (r === 'pris') bilan.instantanes++;
    }
  }

  /* ---------------------------------------------------------------- Fournisseurs : contacts */
  for (const [fournisseur, contacts] of Object.entries(CONTACTS))
    for (const c of contacts) {
      await exiger(await appel('POST', `/api/suppliers/${fournisseur}/contacts`, c), `Contact de ${fournisseur}`);
      bilan.contactsFournisseurs++;
    }

  /* ---------------------------------------------------------------- « Qui décide quoi » du pilotage commun */
  const urlRaci = `/api/grc/${commun}/pilotage/responsabilites/raci`;
  const raci = await exiger<{ matrice: { version: number } | null; roles: { ref: string; libelle: string }[] }>(
    await appel('GET', urlRaci),
    'Matrice « Qui décide quoi »',
  );
  if (!raci.matrice && raci.roles.length) {
    const cases = DECISIONS_RACI.flatMap((d) =>
      Object.entries(LETTRES_RACI[d.id] ?? {}).flatMap(([libelle, lettre]) => {
        const role = raci.roles.find((r) => r.libelle === libelle);
        return role ? [{ decision: d.id, role: role.ref, lettre }] : [];
      }),
    );
    await exiger(
      await appel('PUT', urlRaci, { decisions: DECISIONS_RACI, cases }, ifMatch(0)),
      'Matrice « Qui décide quoi » remplie',
    );
    bilan.decisionsRaci = DECISIONS_RACI.length;
  }

  /* ---------------------------------------------------------------- Documents et liens */
  for (const d of DOCUMENTS) {
    const r = await appel('POST', '/api/documents', Buffer.from(d.texte, 'utf8'), {
      'x-file-name': encodeURIComponent(d.fichier),
      'x-meta': encodeURIComponent(
        JSON.stringify({
          title: d.titre,
          description: 'Document fictif du jeu de démonstration.',
          category: d.categorie,
          tags: d.etiquettes,
          classification: d.classification,
        }),
      ),
    });
    // Dépôt refusé (antivirus exigé et indisponible, par exemple) : compté en avertissement, le chargement continue.
    if (r.statusCode >= 400) {
      bilan.avertissements.push(`Document « ${d.titre} » non déposé (${r.statusCode}).`);
      continue;
    }
    bilan.documents++;
  }
  for (const l of LIENS) {
    await exiger(
      await appel('POST', '/api/links', { ...l, description: 'Lien fictif du jeu de démonstration.' }),
      `Lien « ${l.title} »`,
    );
    bilan.liens++;
  }
  return bilan;
}
