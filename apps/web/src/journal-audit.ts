/* Journal d'audit lisible (critique Verre, constat F33, 11/12/2026).
   Les entrées du journal portent un code technique (`supplier.criterion.attached`), une cible (`legacy:suppliers:<uuid>`,
   identifiant de fiche) et une adresse au format PostgreSQL (`127.0.0.1/32`). L'écran affiche une phrase française, une
   cible nommée sans identifiant technique et l'adresse sans masque ; le code brut reste en info-bulle et dans les exports.

   Le libellé se compose : domaine (premier ou premiers segments du code) + objet + verbe accordé. Les codes que la
   composition rendrait mal ont un libellé exact (LIBELLES_EXACTS). Un code inconnu reste affiché tel quel. */
import { GRC_LABELS, type GrcKind } from '@suivi/shared';

type Genre = 'm' | 'f' | 'mp' | 'fp';
interface Domaine {
  /** Rubrique, en tête du libellé quand le code nomme un objet (« Fournisseurs : critère rattaché »). */
  libelle: string;
  /** Nom de l'objet du domaine, quand le code n'en nomme pas (« Fournisseur modifié »). */
  nom: string;
  genre: Genre;
}

const D = (libelle: string, nom: string, genre: Genre = 'm'): Domaine => ({ libelle, nom, genre });

/** Domaines, par segments de tête du code (le plus long d'abord). */
const DOMAINES: Record<string, Domaine> = {
  veille_reglementaire: D('Veille réglementaire', 'veille réglementaire', 'f'),
  'vulnerabilites.veille': D('Veille des vulnérabilités', 'veille des vulnérabilités', 'f'),
  'vulnerabilites.surface': D('Surface externe', 'surface externe', 'f'),
  'vulnerabilites.suivi': D('Suivi des vulnérabilités', 'suivi des vulnérabilités'),
  vulnerabilites: D('Vulnérabilités', 'vulnérabilités', 'fp'),
  tableau_de_bord: D('Tableau de bord', 'tableau de bord'),
  remise_a_vide: D('Remise à vide', 'remise à vide', 'f'),
  'jeu-de-test': D('Jeu de test', 'jeu de test'),
  'audit.plan': D('Planning d’audit', 'planning d’audit'),
  audit: D('Audit', 'audit'),
  'sup-eval': D('Évaluation fournisseur', 'évaluation fournisseur', 'f'),
  supplier: D('Fournisseurs', 'fournisseur'),
  auth: D('Connexion', 'connexion', 'f'),
  account: D('Mon compte', 'compte'),
  admin: D('Administration', 'administration', 'f'),
  cli: D('Ligne de commande', 'commande', 'f'),
  grc: D('GRC', 'fiche', 'f'),
  carto: D('Cartographie', 'cartographie', 'f'),
  incident: D('Incidents', 'incident'),
  crisis: D('Crise', 'cellule de crise', 'f'),
  plan: D('Plan d’audit', 'plan d’audit'),
  document: D('Documents', 'document'),
  registre: D('Registres', 'registre'),
  library: D('Bibliothèque', 'bibliothèque', 'f'),
  integration: D('Intégrations', 'intégration', 'f'),
  update: D('Mises à jour', 'mise à jour', 'f'),
  backup: D('Sauvegardes', 'sauvegarde', 'f'),
  sauvegarde: D('Sauvegardes', 'sauvegarde', 'f'),
  settings: D('Paramètres', 'paramètres', 'mp'),
  assistant: D('Assistant', 'assistant'),
  securite: D('Sécurité', 'sécurité', 'f'),
  systeme: D('Système', 'système'),
  courriel: D('Courriel', 'courriel'),
  exploitation: D('Exploitation', 'exploitation', 'f'),
  fonction: D('Fonctions', 'fonction', 'f'),
  droit: D('Droits', 'droit'),
  dda: D('Déclaration d’applicabilité', 'déclaration d’applicabilité', 'f'),
  config: D('Configuration GRC', 'configuration', 'f'),
  import: D('Import', 'import'),
  export: D('Export', 'export'),
  link: D('Liens', 'lien'),
  parcours: D('Parcours ISO', 'parcours'),
  pilotage: D('Pilotage', 'pilotage'),
  setup: D('Installation', 'installation', 'f'),
  modules: D('Modules', 'modules', 'mp'),
  operation: D('Opérations', 'opération', 'f'),
  flux: D('Flux externes', 'flux'),
  business: D('Métier', 'politique', 'f'),
  suivi: D('Suivi', 'suivi'),
};

/** Verbes anglais des codes, au participe passé masculin singulier ; accord régulier (+e, +s, +es) sauf mention. */
const VERBES: Record<string, string | [string, string, string, string]> = {
  created: 'créé',
  create: 'créé',
  updated: 'modifié',
  update: 'modifié',
  changed: 'modifié',
  deleted: 'supprimé',
  delete: 'supprimé',
  added: 'ajouté',
  removed: 'retiré',
  attached: 'rattaché',
  detached: 'détaché',
  evaluated: 'évalué',
  exported: 'exporté',
  published: 'publié',
  publish: 'publié',
  promoted: 'promu',
  enabled: 'activé',
  disabled: 'désactivé',
  imported: 'importé',
  saved: 'enregistré',
  selected: 'choisi',
  adopted: 'adopté',
  adopt: 'adopté',
  migrated: 'migré',
  completed: 'terminé',
  finished: 'terminé',
  answered: 'répondu',
  synced: 'synchronisé',
  pushed: 'transmis',
  shifted: 'décalé',
  opened: 'ouvert',
  closed: 'fermé',
  loaded: 'chargé',
  failed: 'en échec',
  issued: 'émis',
  requested: 'demandé',
  request: 'demandé',
  start: 'démarré',
  cancel: 'annulé',
  revoke: 'révoqué',
  revoked: 'révoqué',
  restore: 'restauré',
  rename: 'renommé',
  download: 'téléchargé',
  downloaded: 'téléchargé',
  apply: 'appliqué',
  undo: 'annulé',
  draft: ['mis en brouillon', 'mise en brouillon', 'mis en brouillon', 'mises en brouillon'],
  derive: 'dérivé',
  unlock: 'déverrouillé',
  reset: 'réinitialisé',
  locked: 'verrouillé',
  enrolled: 'enregistré',
  expired: 'expiré',
  neutralized: 'neutralisé',
  archived: 'archivé',
  unarchived: 'désarchivé',
  ordered: 'réordonné',
  interrupted: 'interrompu',
  succeeded: 'réussi',
  running: 'en cours',
  echec: 'en échec',
  termine: 'terminé',
};

/** Mots des codes : noms (avec leur genre, pour accorder un verbe anglais qui suit) et mots français à accentuer. */
const MOTS: Record<string, [string, Genre?]> = {
  // Noms
  criterion: ['critère', 'm'],
  raci: ['RACI', 'm'],
  orphan: ['orphelin', 'm'],
  object: ['fiche', 'f'],
  risk: ['risque', 'm'],
  link: ['lien', 'm'],
  map: ['carte', 'f'],
  version: ['version', 'f'],
  issue: ['type d’anomalie', 'm'],
  kind: ['type', 'm'],
  framework: ['référentiel', 'm'],
  ia: ['IA', 'm'],
  kit: ['kit', 'm'],
  policy: ['politique', 'f'],
  smsi: ['périmètre', 'm'],
  method: ['méthode', 'f'],
  membership: ['rattachement', 'm'],
  study: ['étude', 'f'],
  configuration: ['configuration', 'f'],
  legacy: ['suivi historique', 'm'],
  task: ['tâche', 'f'],
  report: ['rapport', 'm'],
  user: ['compte', 'm'],
  role: ['rôle', 'm'],
  group: ['groupe', 'm'],
  session: ['session', 'f'],
  sessions: ['sessions', 'fp'],
  wall: ['écran mural', 'm'],
  state: ['état', 'm'],
  password: ['mot de passe', 'm'],
  mfa: ['second facteur', 'm'],
  crisis: ['crise', 'f'],
  contact: ['contact', 'm'],
  contacts: ['contacts', 'mp'],
  logo: ['logo', 'm'],
  token: ['jeton', 'm'],
  demo: ['démonstration', 'f'],
  install: ['installation', 'f'],
  sbom: ['nomenclature logicielle', 'f'],
  receipt: ['reçu', 'm'],
  file: ['fichier', 'm'],
  schedule: ['planification', 'f'],
  plan: ['plan', 'm'],
  day: ['journée', 'f'],
  person: ['personne', 'f'],
  slot: ['créneau', 'm'],
  coverage: ['couverture', 'f'],
  cycle: ['cycle', 'm'],
  preparation: ['préparation', 'f'],
  finding: ['constat', 'm'],
  indicator: ['indicateur', 'm'],
  action: ['action', 'f'],
  retex: ['retour d’expérience', 'm'],
  obligation: ['obligation', 'f'],
  cell: ['cellule', 'f'],
  checklist: ['liste de contrôle', 'f'],
  deadline: ['échéance', 'f'],
  log: ['main courante', 'f'],
  mode: ['mode', 'm'],
  scenario: ['scénario', 'm'],
  register: ['registre', 'm'],
  element: ['élément', 'm'],
  perimetres: ['périmètres', 'mp'],
  ordre: ['ordre', 'm'],
  backup: ['sauvegarde', 'f'],
  import: ['import', 'm'],
  check: ['recherche de version', 'f'],
  debute: ['débuté'],
  archivee: ['archivée'],
  tenacy: ['Tenacy', 'm'],
  // Mots français des codes (accents rétablis)
  alerte: ['alerte'],
  alertes: ['alertes'],
  evaluees: ['évaluées'],
  evalues: ['évalués'],
  execution: ['exécution'],
  demandee: ['demandée'],
  demande: ['demandé'],
  terminee: ['terminée'],
  creee: ['créée'],
  cree: ['créé'],
  modifiee: ['modifiée'],
  modifie: ['modifié'],
  modifies: ['modifiés'],
  supprimee: ['supprimée'],
  supprime: ['supprimé'],
  retiree: ['retirée'],
  retire: ['retiré'],
  definie: ['définie'],
  defini: ['défini'],
  reclamee: ['réclamée'],
  expiree: ['expirée'],
  reliee: ['reliée'],
  reliees: ['reliées'],
  deliee: ['déliée'],
  recalculees: ['recalculées'],
  recalcule: ['recalculé'],
  annule: ['annulé'],
  decidee: ['décidée'],
  deposee: ['déposée'],
  proposee: ['proposée'],
  preparee: ['préparée'],
  envoyee: ['envoyée'],
  ecartee: ['écartée'],
  confirmee: ['confirmée'],
  corrigee: ['corrigée'],
  qualifiee: ['qualifiée'],
  reglee: ['réglée'],
  regles: ['réglés'],
  reglage: ['réglage'],
  reglages: ['réglages'],
  echues: ['échues'],
  chargee: ['chargée'],
  executee: ['exécutée'],
  restaure: ['restauré'],
  reinitialise: ['réinitialisé'],
  realignee: ['réalignée'],
  retabli: ['rétabli'],
  importe: ['importé'],
  consultes: ['consultés'],
  purges: ['purgés'],
  purgee: ['purgée'],
  affectees: ['affectées'],
  refusee: ['refusée'],
  refusees: ['refusées'],
  efface: ['effacé'],
  applique: ['appliqué'],
  repris: ['repris'],
  repondue: ['répondue'],
  pris: ['pris'],
  prise: ['prise'],
  en: ['en'],
  compte: ['compte'],
  a: ['à'],
  de: ['de'],
  vulnerabilites: ['vulnérabilités'],
  synchronisation: ['synchronisation'],
  surface: ['surface'],
  liaison: ['liaison'],
  liaisons: ['liaisons'],
  masse: ['masse'],
  etat: ['état'],
  proposition: ['proposition'],
  rapprochement: ['rapprochement'],
  silene: ['Silène'],
  lot: ['lot'],
  rapport: ['rapport'],
  produit: ['produit'],
  priorite: ['priorité'],
  masque: ['masque'],
  machines: ['machines'],
  machine: ['machine'],
  journaux: ['journaux'],
  instantane: ['instantané'],
  groupe: ['groupe'],
  exceptions: ['exceptions'],
  delais: ['délais'],
  cve: ['CVE'],
  tenable: ['Tenable'],
  inconnue: ['inconnue'],
  consultation: ['consultation'],
  cpe: ['dictionnaire CPE'],
  copie: ['copie'],
  chargement: ['chargement'],
  annuaire: ['annuaire'],
  noms: ['noms'],
  annonces: ['annonces'],
  collecte: ['collecte'],
  frequence: ['fréquence'],
  source: ['source'],
  publication: ['publication'],
  mots: ['mots'],
  cles: ['clés'],
  cle: ['clé'],
  suspendue: ['suspendue'],
  partage: ['partage'],
  modele: ['modèle'],
  mandataire: ['mandataire'],
  mot: ['mot'],
  passe: ['passe'],
  poivre: ['poivre'],
  secours: ['de secours'],
  demonstration: ['démonstration'],
  enjeux: ['enjeux'],
  sens: ['sens'],
  fiches: ['fiches'],
  pestel: ['PESTEL'],
  association: ['association'],
  secret: ['secret'],
  secrets: ['secrets'],
  invalides: ['invalides'],
  invalide: ['invalide'],
  declaration: ['déclaration'],
  ouverte: ['ouverte'],
  complement: ['complément'],
  qualification: ['qualification'],
  revue: ['revue'],
  exigence: ['exigence', 'f'],
  referentiel: ['référentiel'],
  ecarts: ['écarts'],
  externe: ['externe'],
  espace: ['espace'],
  disque: ['disque'],
  bas: ['bas'],
  adresse: ['adresse'],
  site: ['du site'],
  test: ['test'],
  ronde: ['ronde'],
  avis: ['avis'],
  rappel: ['rappel'],
  question: ['question'],
  mission: ['mission'],
  close: ['close'],
  methode: ['méthode'],
  memoire: ['mémoire'],
  conversation: ['conversation'],
  message: ['message'],
  calendrier: ['calendrier'],
  annee: ['année'],
  type: ['type'],
  processus: ['de processus'],
  journal: ['journal'],
  technique: ['technique'],
  niveau: ['niveau'],
  scan: ['analyse antivirus'],
  integrite: ['intégrité'],
  changement: ['changement'],
  ancien: ['ancien'],
  incorrect: ['incorrect'],
  change: ['changé'],
  sso: ['SSO'],
  vues: ['vues'],
  questions: ['questions'],
  ouvert: ['ouvert'],
};

/** Libellés exacts des codes que la composition rendrait mal. */
const LIBELLES_EXACTS: Record<string, string> = {
  'auth.login': 'Connexion',
  'auth.logout': 'Déconnexion',
  'auth.mfa_failed': 'Connexion : second facteur refusé',
  'auth.mfa_locked': 'Connexion : second facteur bloqué',
  'auth.rate_limited': 'Connexion : trop de tentatives',
  'auth.account_locked_synthese': 'Connexion : comptes verrouillés (synthèse)',
  'auth.sso_succes': 'Connexion unique réussie',
  'auth.sso_refus': 'Connexion unique refusée',
  'auth.sso_reauth': 'Connexion unique : nouvelle authentification',
  'auth.sso_relecture_demandee': 'Connexion unique : relecture des métadonnées demandée',
  'auth.sso_metadonnees_lues': 'Connexion unique : métadonnées lues',
  'auth.sso_metadonnees_refusees': 'Connexion unique : métadonnées refusées',
  'auth.sso_metadonnees_echec': 'Connexion unique : lecture des métadonnées en échec',
  'auth.sso_fournisseur_cree': 'Connexion unique : fournisseur d’identité créé',
  'auth.sso_fournisseur_modifie': 'Connexion unique : fournisseur d’identité modifié',
  'auth.sso_fournisseur_supprime': 'Connexion unique : fournisseur d’identité supprimé',
  'auth.sso_certificat_expire_bientot': 'Connexion unique : certificat bientôt expiré',
  'account.password_failed': 'Mon compte : mot de passe refusé',
  'account.mfa_enrolled': 'Mon compte : second facteur enregistré',
  'account.mfa_disabled': 'Mon compte : second facteur désactivé',
  'account.expired': 'Compte expiré',
  'account.sessions_revoked': 'Mon compte : sessions révoquées',
  'account.crisis_contact_update': 'Mon compte : contact de crise modifié',
  'admin.user_password_reset': 'Administration : mot de passe d’un compte réinitialisé',
  'admin.user_mfa_reset': 'Administration : second facteur d’un compte réinitialisé',
  'admin.user_crisis_contact': 'Administration : contact de crise d’un compte',
  'admin.state_restore': 'Administration : instantané de l’état restauré',
  'admin.audit_export': 'Administration : journal d’audit exporté',
  'admin.access_review_export': 'Administration : revue des accès exportée',
  'admin.journal_technique_niveau': 'Administration : niveau des journaux techniques modifié',
  'admin.journal_technique_export': 'Administration : journaux techniques exportés',
  'admin.journal_technique_debug_expire': 'Administration : mode de débogage des journaux expiré',
  'admin.type_processus_ordered': 'Administration : types de processus réordonnés',
  'cli.user_unlock': 'Ligne de commande : compte déverrouillé',
  'cli.user_password_reset': 'Ligne de commande : mot de passe réinitialisé',
  'cli.recette_mot_de_passe': 'Ligne de commande : mot de passe fixe du compte de recette locale (poste de test)',
  'cli.user_mfa_reset': 'Ligne de commande : second facteur réinitialisé',
  'cli.sessions_purge': 'Ligne de commande : sessions purgées',
  'settings.update': 'Paramètres modifiés',
  'settings.logo': 'Paramètres : logo déposé',
  'settings.logo_delete': 'Paramètres : logo supprimé',
  'modules.update': 'Modules modifiés',
  'suivi.export': 'Export du suivi',
  'export.legacy': 'Export au format historique',
  'import.apply': 'Import appliqué',
  'import.undo': 'Import annulé',
  'import.tenacy': 'Import Tenacy',
  'import.file_download': 'Import : fichier téléchargé',
  'jeu-de-test.loaded': 'Jeu de test chargé',
  'setup.token_issued': 'Installation : jeton émis',
  'setup.failed': 'Installation en échec',
  'setup.demo_loaded': 'Installation : démonstration chargée',
  'setup.demo_failed': 'Installation : démonstration en échec',
  'setup.flux_questions_vues': 'Installation : questions sur les flux vues',
  'operation.start': 'Opération démarrée',
  'operation.cancel': 'Opération annulée',
  'update.finished': 'Mise à jour terminée',
  'update.neutralized': 'Mise à jour neutralisée',
  'update.install.outside_window': 'Mise à jour : installation hors créneau',
  'update.install.mfa_failed': 'Mise à jour : second facteur refusé',
  'backup.policy': 'Sauvegardes : politique modifiée',
  'backup.schedule_failed': 'Sauvegardes : planification en échec',
  'document.scan_alerte': 'Documents : alerte de l’antivirus',
  'document.version': 'Documents : nouvelle version',
  'grc.export': 'GRC : export',
  'grc.revue.export': 'GRC : revue de direction exportée',
  'grc.legacy.task.completed': 'GRC : tâche historique terminée',
  'grc.study.configuration.migrated': 'GRC : configuration de l’étude migrée',
  'grc.plan_ecarts.created': 'GRC : plan de traitement des écarts créé',
  'grc.referentiel.copie.modifiee': 'GRC : copie du référentiel modifiée',
  'library.ia_kit.imported': 'Bibliothèque : kit IA importé',
  'carto.export': 'Cartographie : export',
  'carto.issue_kind': 'Cartographie : type d’anomalie modifié',
  'carto.object_rename': 'Cartographie : objet renommé',
  'carto.object_create': 'Cartographie : objet créé',
  'business.policy.publish': 'Politique métier publiée',
  'pilotage.register.exported': 'Pilotage : registre exporté',
  'pilotage.legacy.updated': 'Pilotage : suivi modifié',
  'pilotage.enjeux.sens.updated': 'Pilotage : sens des enjeux modifié',
  'pilotage.enjeux.fiches.updated': 'Pilotage : fiches des enjeux modifiées',
  'pilotage.pestel.updated': 'Pilotage : PESTEL modifié',
  'crisis.checklist': 'Crise : liste de contrôle cochée',
  'crisis.cell-opened': 'Cellule de crise ouverte',
  'crisis.cell-closed': 'Cellule de crise fermée',
  'crisis.log-added': 'Crise : entrée de main courante ajoutée',
  'crisis.contacts-imported': 'Crise : contacts importés',
  'crisis.scenario-action-added': 'Crise : action de scénario ajoutée',
  'crisis.scenario-action-updated': 'Crise : action de scénario modifiée',
  'crisis.scenario-action-removed': 'Crise : action de scénario retirée',
  'incident.obligation': 'Incidents : obligation de déclaration',
  'incident.declaration.export': 'Incidents : déclaration exportée',
  'incident.declaration.complement': 'Incidents : complément de déclaration',
  'plan.coverage-synced': 'Plan d’audit : couverture synchronisée',
  'plan.indicator-pushed': 'Plan d’audit : indicateur transmis',
  'sup-eval.answered': 'Évaluation fournisseur : réponse enregistrée',
  'sup-eval.action-created': 'Évaluation fournisseur : action créée',
  'supplier.raci.orphan_deleted': 'Fournisseurs : RACI orphelin supprimé',
  'parcours.association': 'Parcours ISO : association ajoutée',
  'parcours.association_retiree': 'Parcours ISO : association retirée',
  'registre.perimetres.changed': 'Registres : périmètres modifiés',
  'registre.ordre': 'Registres : ordre modifié',
  'registre.element.deplace': 'Registres : élément déplacé',
  'droit.accorde': 'Droit accordé',
  'droit.retire': 'Droit retiré',
  'flux.externe.applique': 'Flux externes : choix appliqué',
  'flux.externe.repris': 'Flux externes : choix repris',
  'securite.alerte_sso': 'Sécurité : alerte sur la connexion unique',
  'securite.alerte_cle': 'Sécurité : alerte sur une clé',
  'courriel.test': 'Courriel : envoi d’essai',
  'courriel.test_demande': 'Courriel : envoi d’essai demandé',
  'vulnerabilites.cve_inconnue.consultation': 'Vulnérabilités : CVE inconnue consultée',
  'vulnerabilites.cve_tenable.reclamee': 'Vulnérabilités : CVE Tenable réclamée',
  'remise_a_vide.executee': 'Remise à vide exécutée',
  'instance_de_test.effacee': 'Instance de test : tout effacé, compte de recette recréé',
  'instance_de_test.donnees_chargees': 'Instance de test : données de test chargées',
  'instance_de_test.donnees_refusees': 'Instance de test : chargement refusé (instance non vide)',
  'instance_de_test.donnees_echec': 'Instance de test : chargement des données en échec',
  'assistant.test': 'Assistant : essai',
  'assistant.question': 'Assistant : question posée',
  'assistant.message': 'Assistant : message',
  'assistant.ronde': 'Assistant : ronde',
  'assistant.rappel': 'Assistant : rappel',
  'assistant.ronde_avis': 'Assistant : avis de ronde',
  'assistant.vulnerabilites.proposition_deposee': 'Assistant : proposition sur les vulnérabilités déposée',
  'assistant.vulnerabilites.proposition_decidee': 'Assistant : proposition sur les vulnérabilités décidée',
  'securite.poivre_integrite': 'Sécurité : intégrité du poivre',
  'securite.poivre_changement.ancien_incorrect': 'Sécurité : changement du poivre refusé (ancien poivre incorrect)',
  'systeme.mandataire.mot_de_passe_defini': 'Système : mot de passe du mandataire défini',
  'systeme.mandataire.mot_de_passe_retire': 'Système : mot de passe du mandataire retiré',
  'systeme.mandataire.mot_de_passe_efface': 'Système : mot de passe du mandataire effacé',
  'admin.calendrier_annee_retiree': 'Administration : année retirée d’un calendrier',
  'integration.frequence': 'Intégrations : fréquence modifiée',
  'vulnerabilites.veille.frequence': 'Veille des vulnérabilités : fréquence modifiée',
  'vulnerabilites.priorite.reglage_modifie': 'Vulnérabilités : réglage de la priorité modifié',
  'vulnerabilites.masque.reglage_modifie': 'Vulnérabilités : réglage du masque modifié',
  'vulnerabilites.silene.lot': 'Vulnérabilités : lot Silène importé',
  'vulnerabilites.import.lot': 'Vulnérabilités : lot importé',
  'vulnerabilites.exceptions.rappel': 'Vulnérabilités : rappel des exceptions',
  'vulnerabilites.groupe.machines': 'Vulnérabilités : machines d’un groupe modifiées',
  'vulnerabilites.annuaire.noms.consultes': 'Vulnérabilités : noms de l’annuaire consultés',
  'vulnerabilites.annuaire.import.supprime': 'Vulnérabilités : import de l’annuaire supprimé',
  'vulnerabilites.alerte.niveau': 'Vulnérabilités : niveau d’une alerte modifié',
  'vulnerabilites.annonces.reglage': 'Vulnérabilités : réglage des annonces modifié',
  'vulnerabilites.cpe.reglage': 'Vulnérabilités : réglage du dictionnaire CPE modifié',
  'vulnerabilites.cpe.copie.demandee': 'Vulnérabilités : copie du dictionnaire CPE demandée',
  'vulnerabilites.cpe.copie.supprimee': 'Vulnérabilités : copie du dictionnaire CPE supprimée',
  'vulnerabilites.cpe.chargement.termine': 'Vulnérabilités : chargement du dictionnaire CPE terminé',
  'vulnerabilites.cpe.chargement.echec': 'Vulnérabilités : chargement du dictionnaire CPE en échec',
};

/** Opérations d'exploitation (OperationKind) et leurs états (OperationStatus). */
const OPERATIONS: Record<string, string> = {
  verify: 'Vérification d’une sauvegarde',
  restore: 'Restauration',
  tls_install: 'Installation d’un certificat',
  tls_reset: 'Remise à zéro du certificat',
  tls_internal: 'Certificat interne',
  tls_acme: 'Certificat ACME',
};
const ETATS_OPERATION: Record<string, string> = {
  request: 'demande',
  en_attente: 'en attente',
  en_cours: 'en cours',
  reussie: 'réussite',
  echec: 'échec',
  annulee: 'annulation',
  intervention: 'intervention requise',
};

const SEPARATEURS = /[._-]/;
const majuscule = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

function accorder(verbe: string | [string, string, string, string], genre: Genre): string {
  if (Array.isArray(verbe)) return verbe[['m', 'f', 'mp', 'fp'].indexOf(genre)]!;
  // Participes invariables ou locutions (« en échec », « en cours », « mis en brouillon » s'accorde mal : laissé tel quel).
  if (verbe.includes(' ')) return verbe;
  const fin = genre === 'm' ? '' : genre === 'f' ? 'e' : genre === 'mp' ? 's' : 'es';
  // « promu » → « promue », « pris » → « prise » ; un participe en « s » ne prend pas de second « s ».
  if (fin === 's' && verbe.endsWith('s')) return verbe;
  if (fin === 'es' && verbe.endsWith('s')) return `${verbe}es`;
  return `${verbe}${fin}`;
}

function domaineDe(segments: string[]): [Domaine, number] | null {
  for (let n = Math.min(segments.length, 3); n >= 1; n--) {
    const d = DOMAINES[segments.slice(0, n).join('.')];
    if (d) return [d, n];
  }
  return null;
}

/** Phrase française pour un code d'action du journal ; le code lui-même s'il est inconnu. */
export function libelleActionAudit(code: string): string {
  const exact = LIBELLES_EXACTS[code];
  if (exact) return exact;
  // Opérations d'exploitation : `operation.<type>.request` ou `operation.<type>.<état>`.
  const op = /^operation\.([a-z_]+)\.([a-z_]+)$/.exec(code);
  if (op && OPERATIONS[op[1]!] && ETATS_OPERATION[op[2]!]) return `${OPERATIONS[op[1]!]} : ${ETATS_OPERATION[op[2]!]}`;
  // Domaine : segments séparés par « . » (les domaines composés s'écrivent avec « _ » ou « - »).
  const points = code.split('.');
  const trouve = domaineDe(points);
  if (!trouve) return code;
  const [domaine, n] = trouve;
  const reste = points.slice(n).join('.').split(SEPARATEURS).filter(Boolean);
  if (!reste.length) return majuscule(domaine.nom);
  let genre: Genre | null = null;
  const mots: string[] = [];
  for (const t of reste) {
    const verbe = VERBES[t];
    if (verbe) {
      mots.push(accorder(verbe, genre ?? (mots.length ? 'm' : domaine.genre)));
      continue;
    }
    const mot = MOTS[t];
    if (!mot) return code;
    if (mot[1] && genre === null) genre = mot[1];
    mots.push(mot[0]);
  }
  // Seul un verbe ou un participe : « Fournisseur modifié », « Intégration supprimée ». Sinon : « Fournisseurs : critère
  // rattaché ».
  if (reste.length === 1 && (VERBES[reste[0]!] || /é(e?s?)$/.test(mots[0]!)))
    return `${majuscule(domaine.nom)} ${mots[0]}`;
  return `${domaine.libelle} : ${mots.join(' ')}`;
}

/** Collections du suivi historique nommées dans les cibles `legacy:<collection>:<identifiant>`. */
const COLLECTIONS: Record<string, string> = {
  processes: 'Processus',
  items: 'Exigence',
  crisis: 'Cellule de crise',
  suppliers: 'Fournisseur',
  incidents: 'Incident',
  plans: 'Plan d’audit',
  plan: 'Planning d’audit',
  indicators: 'Indicateur',
  supEvals: 'Évaluation fournisseur',
  swots: 'Analyse SWOT',
  objectives: 'Objectif',
  scope: 'Périmètre',
  reviews: 'Revue de direction',
  roles: 'Rôle',
  recurring: 'Tâche récurrente',
  dda: 'Déclaration d’applicabilité',
  cycle: 'Cycle d’audit',
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Identifiant technique : UUID, ou suite opaque de chiffres et lettres sans séparateur lisible. */
const technique = (id: string) => UUID.test(id) || /^[0-9a-f]{16,}$/i.test(id);

/** Nom lisible d'une cible du journal ; l'identifiant technique n'est jamais affiché (il reste en info-bulle). */
/** Préfixes des cibles composées du journal. */
const PREFIXES_CIBLE: Record<string, string> = { dda: 'Déclaration d’applicabilité' };

export function libelleCibleAudit(cible: string, details?: Record<string, unknown> | null): string {
  if (!cible) return '';
  if (cible.startsWith('legacy:')) {
    const [, collection = '', ...reste] = cible.split(':');
    const id = reste.join(':');
    const nom = COLLECTIONS[collection] ?? 'Suivi';
    // « legacy:suppliers:SUP-003 » → « Fournisseur SUP-003 » ; un UUID est tu.
    return id && !technique(id) ? `${nom} ${id}` : nom;
  }
  if (/^map:/.test(cible)) return 'Carte';
  // Cible composée (« dda:<périmètre>:<fiche> », par exemple) : le préfixe nommé, les segments techniques tus (revue de
  // code du 11/12/2026).
  if (cible.includes(':') && cible.split(':').some((r) => technique(r))) {
    const [prefixe = '', ...reste] = cible.split(':');
    const lisibles = reste.filter((r) => r && !technique(r));
    const nom = PREFIXES_CIBLE[prefixe] ?? (technique(prefixe) ? 'Fiche' : prefixe);
    return [nom, ...lisibles].join(' ');
  }
  if (technique(cible)) {
    const kind = typeof details?.kind === 'string' ? details.kind : undefined;
    return (kind && GRC_LABELS[kind as GrcKind]) || 'Fiche';
  }
  return cible;
}

/** Adresse du journal sans le masque d'hôte ajouté par PostgreSQL (`/32`, `/128`). */
export const adresseAudit = (ip: string | null | undefined) => (ip ?? '').replace(/\/(32|128)$/, '');
