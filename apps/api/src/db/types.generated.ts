/* Types des tables et vues de la base, générés depuis la base migrée (ADR 0062). NE PAS MODIFIER À LA MAIN :
   pnpm --filter @suivi/api db:types ; la CI régénère ce fichier et échoue s’il diffère. */
import type { ColumnType, Generated, GeneratedAlways } from 'kysely';

export type JsonValue = string | number | boolean | null | JsonValue[] | { [k: string]: JsonValue };

export interface AppState {
  id: Generated<number>;
  version: number;
  data: ColumnType<JsonValue, string, string>;
  sha256: string;
  updated_at: ColumnType<Date, Date | string | undefined, Date | string>;
  updated_by: Generated<string>;
  import_batch_id: number | null;
}

export interface AssistantConsommation {
  jour: ColumnType<Date, Date | string, Date | string>;
  jetons_entree: Generated<number>;
  jetons_sortie: Generated<number>;
  appels: Generated<number>;
}

export interface AssistantConversations {
  id: Generated<string>;
  user_id: string;
  profil: string;
  titre: Generated<string>;
  etat: Generated<"pret" | "en_cours">;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
  updated_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface AssistantMemoire {
  id: Generated<string>;
  profil: string;
  contenu: string;
  ronde_id: string | null;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface AssistantMessages {
  id: Generated<string>;
  conversation_id: string;
  role: "utilisateur" | "assistant";
  contenu: string;
  sources: ColumnType<JsonValue, string | undefined, string>;
  outils: ColumnType<JsonValue, string | undefined, string>;
  erreur: Generated<boolean>;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface AssistantMethodes {
  id: Generated<string>;
  profil: string;
  titre: string;
  contenu: string;
  etat: Generated<"proposee" | "validee" | "refusee">;
  origine: Generated<"assistant" | "personne">;
  ronde_id: string | null;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
  decided_by: Generated<string>;
  decided_at: ColumnType<Date | null, Date | string | null, Date | string | null>;
}

export interface AssistantMissions {
  id: Generated<string>;
  profil: string;
  consigne: string;
  etat: Generated<"ouverte" | "close">;
  created_by: Generated<string>;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
  closed_by: Generated<string>;
  closed_at: ColumnType<Date | null, Date | string | null, Date | string | null>;
}

export interface AssistantProfils {
  id: "mise_en_oeuvre" | "audit_interne";
  actif: Generated<boolean>;
  perimetres: Generated<string[]>;
  ronde_quotidienne: Generated<boolean>;
  referent_id: string | null;
  documents: Generated<boolean>;
  classification_max: Generated<"public" | "interne" | "restreint" | "confidentiel">;
  tous_perimetres: Generated<boolean>;
}

export interface AssistantPropositions {
  id: Generated<string>;
  profil: string;
  ronde_id: string | null;
  referent_id: string | null;
  smsi_id: string;
  type: "action" | "constat";
  titre: string;
  description: Generated<string>;
  echeance: ColumnType<Date | null, Date | string | null, Date | string | null>;
  source_id: string | null;
  source_nom: Generated<string>;
  source_version: number | null;
  etat: Generated<"en_attente" | "confirmee" | "rejetee">;
  decided_by: Generated<string>;
  decided_at: ColumnType<Date | null, Date | string | null, Date | string | null>;
  decision_note: Generated<string>;
  objet_cree: string | null;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
  nature: Generated<"" | "observation" | "nonconformity" | "opportunity">;
  source_issue_assistant: Generated<boolean>;
}

export interface AssistantQuestions {
  id: Generated<string>;
  profil: string;
  ronde_id: string | null;
  referent_id: string | null;
  smsi_id: string;
  object_id: string;
  objet_nom: Generated<string>;
  user_id: string;
  notification_id: string | null;
  texte: string;
  etat: Generated<"ouverte" | "repondue" | "sans_reponse">;
  reponse: Generated<string>;
  repondue_at: ColumnType<Date | null, Date | string | null, Date | string | null>;
  lue_at: ColumnType<Date | null, Date | string | null, Date | string | null>;
  relances: Generated<number>;
  relancee_at: ColumnType<Date | null, Date | string | null, Date | string | null>;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface AssistantReglages {
  id: number;
  actif: Generated<boolean>;
  adresse: Generated<string>;
  modele: Generated<string>;
  budget_jetons_jour: Generated<number>;
  version: Generated<number>;
  updated_at: ColumnType<Date | null, Date | string | null, Date | string | null>;
  updated_by: Generated<string>;
  en_pause: Generated<boolean>;
  heure_ronde: Generated<number>;
  plafond_rappels_jour: Generated<number>;
  contexte: Generated<string>;
  delai_relance_jours: Generated<number>;
  jour_synthese: Generated<number>;
  rondes_sur_evenement: Generated<boolean>;
}

export interface AssistantRondes {
  id: Generated<string>;
  profil: string;
  declencheur: "planifiee" | "manuelle" | "synthese" | "evenement";
  etat: Generated<"en_cours" | "terminee" | "echec">;
  referent_id: string | null;
  referent: Generated<string>;
  demandee_par: Generated<string>;
  debut: ColumnType<Date, Date | string | undefined, Date | string>;
  fin: ColumnType<Date | null, Date | string | null, Date | string | null>;
  rapport: Generated<string>;
  erreur: Generated<string>;
  sources: ColumnType<JsonValue, string | undefined, string>;
  outils: ColumnType<JsonValue, string | undefined, string>;
  rappels: Generated<number>;
  notes: Generated<number>;
  jetons_entree: Generated<number>;
  jetons_sortie: Generated<number>;
  appels: Generated<number>;
  avis: "utile" | "inutile" | null;
  avis_motif: Generated<string>;
  avis_par: Generated<string>;
  methodes: Generated<number>;
  actions: ColumnType<JsonValue, string | undefined, string>;
  propositions: Generated<number>;
}

export interface AuditLog {
  id: Generated<number>;
  ts: ColumnType<Date, Date | string | undefined, Date | string>;
  user_id: string | null;
  username: Generated<string>;
  ip: string | null;
  action: string;
  target: Generated<string>;
  details: ColumnType<JsonValue, string | undefined, string>;
}

export interface BackupJobs {
  id: Generated<string>;
  request_id: string;
  status: Generated<"en_attente" | "en_cours" | "reussie" | "echec" | "annulee">;
  requested_by: string;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
  started_at: ColumnType<Date | null, Date | string | null, Date | string | null>;
  finished_at: ColumnType<Date | null, Date | string | null, Date | string | null>;
  version: Generated<number>;
  report: ColumnType<JsonValue | null, string | null, string | null>;
  message: Generated<string>;
}

export interface BackupPolicy {
  id: number;
  enabled: Generated<boolean>;
  hour_utc: Generated<number>;
  minute_utc: Generated<number>;
  days: Generated<number[]>;
  retention_days: Generated<number>;
  version: Generated<number>;
  max_backups: Generated<number>;
  pre_update_backups: Generated<number>;
}

export interface BackupWorker {
  id: number;
  seen_at: ColumnType<Date, Date | string, Date | string>;
  ready: boolean;
  message: string;
}

export interface BusinessPolicyConfiguration {
  id: number;
  version: number;
}

export interface BusinessPolicyVersions {
  version: number;
  definition: ColumnType<JsonValue, string, string>;
  reason: string;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
  created_by: string;
}

export interface CalendriersPlateforme {
  id: Generated<string>;
  name: string;
  kind: "feries" | "autre";
  created_by: string;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface CalendriersPlateformeJournal {
  seq: Generated<number>;
  calendrier_id: string;
  operation: "creer" | "generer" | "importer" | "retirer_annee" | "supprimer";
  year: number | null;
  days_added: Generated<number>;
  days_removed: Generated<number>;
  provenance: Generated<string>;
  reason: Generated<string>;
  created_by: string;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface CalendriersPlateformeJours {
  calendrier_id: string;
  day: ColumnType<Date, Date | string, Date | string>;
  label: Generated<string>;
  origin: "calcul" | "ical";
  added_by: string;
  added_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface CfgItems {
  id: Generated<string>;
  kind: "scale" | "matrix" | "mapping" | "criteria" | "taxonomy";
  key: string;
  scope: Generated<"instance" | "smsi">;
  smsi_id: string | null;
  state: Generated<"draft" | "active" | "archived">;
  draft: ColumnType<JsonValue | null, string | null, string | null>;
  current_version: number | null;
  derived_from_id: string | null;
  derived_from_version: number | null;
  origin: ColumnType<JsonValue, string | undefined, string>;
  version: Generated<number>;
  created_by: string;
  updated_by: string;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
  updated_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface CfgUsages {
  item_id: string;
  item_version: number;
  consumer_kind: "cfg_version" | "method_version" | "analysis";
  consumer_id: string;
  consumer_version: Generated<number>;
  created_by: string;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface CfgVersions {
  item_id: string;
  version: number;
  definition: ColumnType<JsonValue, string, string>;
  reason: string;
  created_by: string;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface ContactsCriseComptes {
  user_id: string;
  role_crise: Generated<string>;
  telephone: Generated<string>;
  telephone2: Generated<string>;
  disponibilite: Generated<string>;
  cle: Generated<boolean>;
  tous_perimetres: Generated<boolean>;
  perimetres: Generated<string[]>;
  mis_a_jour: ColumnType<Date, Date | string | undefined, Date | string>;
  updated_by: Generated<string>;
  version: Generated<number>;
}

export interface ContributionsElements {
  id: Generated<string>;
  objet_id: string;
  request_id: string;
  seq: number;
  kind: "commentaire" | "preuve";
  comment: Generated<string>;
  proof_ref: Generated<string>;
  created_by: string;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface CourrielJobs {
  id: Generated<string>;
  kind: "test" | "notification";
  status: Generated<"en_attente" | "en_cours" | "reussie" | "echec">;
  requested_by: string;
  to_address: string;
  result: ColumnType<JsonValue | null, string | null, string | null>;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
  started_at: ColumnType<Date | null, Date | string | null, Date | string | null>;
  finished_at: ColumnType<Date | null, Date | string | null, Date | string | null>;
  notification_id: string | null;
  user_id: string | null;
  subject: string | null;
  body: string | null;
  attempts: Generated<number>;
  next_attempt_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface DdaPerimetres {
  smsi_id: string;
  mesure_id: string;
  data: ColumnType<JsonValue, string | undefined, string>;
  updated_by: string;
  updated_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface DocumentTextes {
  document_id: string;
  version: number;
  etat: "extrait" | "non_lu" | "echec";
  motif: Generated<string>;
  texte: Generated<string>;
  recherche: GeneratedAlways<string | null>;
  extrait_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface DocumentVersions {
  document_id: string;
  version: number;
  filename: string;
  mime: string;
  size: number;
  sha256: string;
  key_id: string;
  iv: Buffer;
  auth_tag: Buffer;
  content: Buffer;
  scan_status: Generated<string>;
  uploaded_by: string;
  uploaded_at: ColumnType<Date, Date | string | undefined, Date | string>;
  comment: Generated<string>;
}

export interface Documents {
  id: Generated<string>;
  title: string;
  description: Generated<string>;
  category: Generated<string>;
  refs: Generated<string[]>;
  tags: Generated<string[]>;
  classification: Generated<"public" | "interne" | "restreint" | "confidentiel">;
  current_version: Generated<number>;
  created_by: string;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
  updated_by: string;
  updated_at: ColumnType<Date, Date | string | undefined, Date | string>;
  deleted_at: ColumnType<Date | null, Date | string | null, Date | string | null>;
  deleted_by: string | null;
  version: Generated<number>;
  legacy_id: string | null;
  import_batch_id: number | null;
  extra: ColumnType<JsonValue, string | undefined, string>;
}

export interface DroitsRessources {
  id: Generated<string>;
  resource_type: "registre" | "objet";
  resource_id: string;
  subject_type: "utilisateur" | "groupe";
  subject_id: string;
  role: "lecteur" | "contributeur" | "gestionnaire";
  granted_by: string;
  granted_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface FluxExternes {
  module: string;
  ouvert: Generated<boolean>;
  decide_par: string | null;
  decide_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  applique: "ouvert" | "ferme" | "erreur" | null;
  applique_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  erreur: string | null;
}

export interface FonctionMembres {
  fonction_id: string;
  user_id: string;
}

export interface Fonctions {
  id: Generated<string>;
  name: string;
  description: Generated<string>;
  archived: Generated<boolean>;
  created_by: string;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
  updated_by: string;
  updated_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface FournisseursContacts {
  id: Generated<string>;
  fournisseur_id: string;
  type: "technique" | "commercial" | "contractuel" | "securite" | "facturation" | "autre";
  nom: Generated<string>;
  prenom: Generated<string>;
  role: Generated<string>;
  email: Generated<string>;
  telephone: Generated<string>;
  ordre: Generated<number>;
  version: Generated<number>;
  cree_le: ColumnType<Date, Date | string | undefined, Date | string>;
  mise_a_jour_le: ColumnType<Date, Date | string | undefined, Date | string>;
  mise_a_jour_par: string;
}

export interface FournisseursLogos {
  fournisseur_id: string;
  type_mime: "image/png" | "image/jpeg";
  contenu: Buffer;
  version: Generated<number>;
  mise_a_jour_le: ColumnType<Date, Date | string | undefined, Date | string>;
  mise_a_jour_par: string;
}

export interface FournisseursRaci {
  fournisseur_id: string;
  activites: ColumnType<JsonValue, string, string>;
  acteurs: ColumnType<JsonValue, string, string>;
  cases: ColumnType<JsonValue, string, string>;
  version: Generated<number>;
  mise_a_jour_le: ColumnType<Date, Date | string | undefined, Date | string>;
  mise_a_jour_par: string;
}

export interface GrcFrameworkCopyVersions {
  smsi_id: string;
  framework_id: string;
  version: number;
  source_version: number;
  definition: ColumnType<JsonValue, string, string>;
  reason: string;
  created_by: string;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface GrcFrameworkVersions {
  id: Generated<string>;
  framework_id: string;
  smsi_id: string;
  version: number;
  definition: ColumnType<JsonValue, string, string>;
  reason: string;
  created_by: string;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface GrcLinks {
  id: Generated<string>;
  smsi_id: string;
  source_id: string | null;
  source_ref: string;
  target_ref: string;
  type: string;
  note: Generated<string>;
  created_by: string;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface GrcMembers {
  smsi_id: string;
  user_id: string;
  can_write: Generated<boolean>;
}

export interface GrcMethodVersions {
  id: Generated<string>;
  method_id: string;
  smsi_id: string;
  version: number;
  definition: ColumnType<JsonValue, string, string>;
  reason: string;
  created_by: string;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface GrcNotifications {
  id: Generated<string>;
  smsi_id: string | null;
  object_id: string | null;
  user_id: string;
  kind: string;
  due_key: string;
  title: string;
  message: string;
  read_at: ColumnType<Date | null, Date | string | null, Date | string | null>;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
  canal_application: Generated<boolean>;
  avis: "utile" | "inutile" | null;
}

export interface GrcObjectVersions {
  id: Generated<string>;
  object_id: string;
  smsi_id: string;
  version: number;
  snapshot: ColumnType<JsonValue, string, string>;
  reason: string;
  created_by: string;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface GrcObjects {
  id: Generated<string>;
  smsi_id: string;
  kind: string;
  module: string;
  name: string;
  data: ColumnType<JsonValue, string | undefined, string>;
  version: Generated<number>;
  archived: Generated<boolean>;
  legacy_key: string | null;
  legacy_id: string | null;
  import_batch_id: number | null;
  extra: ColumnType<JsonValue, string | undefined, string>;
  created_by: string;
  updated_by: string;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
  updated_at: ColumnType<Date, Date | string | undefined, Date | string>;
  registre_id: string | null;
  rang: number | null;
  repere: number | null;
  repere_etude_id: string | null;
}

export interface GrcOccurrences {
  series_id: string;
  slot: string;
  action_id: string;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface GrcReperesEtudes {
  etude_id: string;
  kind: "strategic_scenario" | "operational_scenario";
  dernier: number;
}

export interface GrcRequirementAssessments {
  id: Generated<string>;
  smsi_id: string;
  framework_id: string;
  framework_version: number;
  requirement_id: string;
  version: number;
  applicability: Generated<"a_determiner" | "applicable" | "exclue">;
  justification: Generated<string>;
  implementation: Generated<"aucune" | "partielle" | "complete">;
  implementation_note: Generated<string>;
  tested_at: ColumnType<Date | null, Date | string | null, Date | string | null>;
  test_result: "conforme" | "non_conforme" | null;
  test_note: Generated<string>;
  test_ref: Generated<string>;
  validated_at: ColumnType<Date | null, Date | string | null, Date | string | null>;
  validated_by: string | null;
  validation_note: Generated<string>;
  reason: string;
  created_by: string;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface GrcRiskEvaluations {
  id: Generated<string>;
  risk_id: string;
  smsi_id: string;
  method_version_id: string;
  revision: number;
  risk_snapshot: ColumnType<JsonValue, string, string>;
  ratings: ColumnType<JsonValue, string, string>;
  result: ColumnType<JsonValue, string, string>;
  rationale: string;
  decision: string;
  request_id: string;
  user_id: string;
  created_by: string;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface GrcScopeFrameworks {
  smsi_id: string;
  framework_id: string;
  version: number;
  enabled: Generated<boolean>;
  attached_by: string;
  attached_at: ColumnType<Date, Date | string | undefined, Date | string>;
  status: Generated<"preparation" | "applique">;
  status_by: string | null;
  status_at: ColumnType<Date | null, Date | string | null, Date | string | null>;
  copy_version: number | null;
}

export interface GrcSeries {
  object_id: string;
  next_index: Generated<number>;
  checked_at: ColumnType<Date | null, Date | string | null, Date | string | null>;
}

export interface GrcSmsis {
  id: Generated<string>;
  name: string;
  scope: Generated<string>;
  visibility: Generated<"instance" | "restricted">;
  risk_method_id: string | null;
  risk_method_version: number | null;
  timezone: Generated<string>;
  business_version: number;
  version: Generated<number>;
  created_by: string;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
  updated_at: ColumnType<Date, Date | string | undefined, Date | string>;
  nature: Generated<string>;
  parent_id: string | null;
  entity_kind: Generated<"organisation" | "fournisseur">;
  inherit_frameworks: Generated<boolean>;
  supplier_id: string | null;
}

export interface GroupRoles {
  group_id: string;
  role_id: string;
}

export interface Groups {
  id: Generated<string>;
  name: string;
  description: Generated<string>;
  version: Generated<number>;
  created_by: Generated<string>;
  updated_by: Generated<string>;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
  updated_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface ImportBatches {
  id: Generated<number>;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
  created_by: string;
  filename: string;
  size: number;
  sha256: string;
  source_schema: number;
  envelope: Generated<boolean>;
  mode: "init" | "merge" | "replace";
  module: string | null;
  modules: Generated<string[]>;
  report: ColumnType<JsonValue, string, string>;
  raw_key_id: string;
  raw_iv: Buffer;
  raw_tag: Buffer;
  raw_content: Buffer;
  before_state: ColumnType<JsonValue, string, string>;
  after_state: ColumnType<JsonValue, string, string>;
  state_version_before: number | null;
  state_version_after: number | null;
  status: Generated<"applied" | "undone">;
  undone_at: ColumnType<Date | null, Date | string | null, Date | string | null>;
  undone_by: string | null;
  version: Generated<number>;
}

export interface IncidentsDeclarations {
  id: Generated<string>;
  incident_id: string;
  smsi_id: string;
  regime: "sante" | "nis2";
  etape: "signalement" | "alerte_precoce" | "notification" | "rapport_final" | "complement";
  liee_a: string | null;
  origine: "proposition" | "manuelle" | "complement";
  statut: "proposee" | "a_declarer" | "non_requise" | "envoyee";
  depart: ColumnType<Date | null, Date | string | null, Date | string | null>;
  echeance: ColumnType<Date | null, Date | string | null, Date | string | null>;
  rubriques: ColumnType<JsonValue, string | undefined, string>;
  reference: Generated<string>;
  motif: string | null;
  decide_par: string | null;
  decide_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  envoyee_par: string | null;
  envoyee_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  contenu: ColumnType<JsonValue | null, string | null, string | null>;
  version: Generated<number>;
  cree_le: ColumnType<Date, Date | string | undefined, Date | string>;
  cree_par: string;
  maj_le: ColumnType<Date, Date | string | undefined, Date | string>;
  maj_par: string;
}

export interface IntegrationExecutions {
  id: Generated<string>;
  integration_id: string;
  operation: string;
  origine: Generated<"manuel" | "planifie">;
  etat: Generated<"en_file" | "en_cours" | "recu" | "echec" | "expire">;
  demande_par: string;
  demande_le: ColumnType<Date, Date | string | undefined, Date | string>;
  debute_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  termine_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  resultat: ColumnType<JsonValue | null, string | null, string | null>;
  erreur: string | null;
}

export interface Integrations {
  id: Generated<string>;
  type: string;
  nom: string;
  smsi_id: string | null;
  configuration: ColumnType<JsonValue, string | undefined, string>;
  actif: Generated<boolean>;
  version: Generated<number>;
  created_by: string;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
  updated_by: string;
  updated_at: ColumnType<Date, Date | string | undefined, Date | string>;
  frequence_heures: number | null;
}

export interface JournalTechniqueConfig {
  id: number;
  niveau: Generated<"info" | "warn">;
  debug_jusqua: ColumnType<Date | null, Date | string | null, Date | string | null>;
  modifie_par: Generated<string>;
  modifie_le: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface LibFrameworkPromotions {
  source_framework_id: string;
  source_version: number;
  smsi_id: string;
  library_framework_id: string;
  library_version: number;
  promoted_by: string;
  promoted_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface LibFrameworkVersions {
  id: Generated<string>;
  framework_id: string;
  version: number;
  definition: ColumnType<JsonValue, string, string>;
  reason: string;
  created_by: string;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface LibFrameworks {
  id: Generated<string>;
  identifier: string;
  name: string;
  version: Generated<number>;
  created_by: string;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
  updated_by: string;
  updated_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface LibKitIa {
  id: Generated<string>;
  sha256: string;
  kit_version: string;
  framework_id: string;
  framework_version: number;
  annexes: ColumnType<JsonValue, string, string>;
  reason: string;
  imported_by: string;
  imported_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface Links {
  id: Generated<string>;
  title: string;
  url: string;
  description: Generated<string>;
  category: Generated<string>;
  refs: Generated<string[]>;
  tags: Generated<string[]>;
  created_by: string;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
  updated_by: string;
  updated_at: ColumnType<Date, Date | string | undefined, Date | string>;
  deleted_at: ColumnType<Date | null, Date | string | null, Date | string | null>;
  deleted_by: string | null;
  version: Generated<number>;
  legacy_id: string | null;
  import_batch_id: number | null;
  extra: ColumnType<JsonValue, string | undefined, string>;
}

export interface MapVersions {
  id: Generated<string>;
  map_id: string;
  label: string;
  layout: ColumnType<JsonValue, string, string>;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
  created_by: string;
  legacy_id: string | null;
  import_batch_id: number | null;
  extra: ColumnType<JsonValue, string | undefined, string>;
}

export interface Maps {
  id: Generated<string>;
  view: "context" | "process";
  name: string;
  layout: ColumnType<JsonValue, string, string>;
  settings: ColumnType<JsonValue, string | undefined, string>;
  version: Generated<number>;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
  created_by: string;
  updated_at: ColumnType<Date, Date | string | undefined, Date | string>;
  updated_by: string;
  legacy_id: string | null;
  import_batch_id: number | null;
  extra: ColumnType<JsonValue, string | undefined, string>;
}

export interface Metriques {
  id: Generated<string>;
  smsi_id: string;
  nom: string;
  unite: Generated<string>;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
  created_by: string;
}

export interface MetriquesReleves {
  metrique_id: string;
  occurrence_id: string;
  date: ColumnType<Date, Date | string, Date | string>;
  valeur: number;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
  created_by: string;
}

export interface ModuleActivation {
  id: number;
  version: Generated<number>;
  disabled: Generated<string[]>;
  updated_at: ColumnType<Date, Date | string | undefined, Date | string>;
  updated_by: Generated<string>;
}

export interface NotificationPortees {
  portee_kind: "groupe" | "role" | "utilisateur";
  portee_id: string;
  version: Generated<number>;
  updated_by: string;
  updated_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface NotificationReglages {
  portee_kind: "groupe" | "role" | "utilisateur";
  portee_id: string;
  type: string;
  canal: "application" | "courriel";
  valeur: boolean;
  updated_by: string;
  updated_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface OccurrenceValidations {
  id: Generated<string>;
  objet_id: string;
  request_id: string;
  seq: number;
  kind: "validation" | "reouverture";
  result: "ok" | "ko" | "na" | null;
  comment: Generated<string>;
  proof_ref: Generated<string>;
  created_by: string;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
  mesures: ColumnType<JsonValue, string | undefined, string>;
}

export interface OperationJobs {
  id: Generated<string>;
  request_id: string;
  kind: "verify" | "restore" | "tls_install" | "tls_reset" | "tls_internal" | "tls_acme";
  status: Generated<"en_attente" | "en_cours" | "reussie" | "echec" | "annulee" | "intervention">;
  requested_by: string;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
  started_at: ColumnType<Date | null, Date | string | null, Date | string | null>;
  finished_at: ColumnType<Date | null, Date | string | null, Date | string | null>;
  version: Generated<number>;
  certificate_fingerprint: string | null;
  archive_id: string | null;
  sha256: string | null;
  payload: ColumnType<JsonValue, string | undefined, string>;
  secret: Buffer | null;
  phase: Generated<string>;
  message: Generated<string>;
}

export interface OperationReceipts {
  id: string;
  status: string;
}

export interface ParcoursAssociations {
  seq: Generated<number>;
  smsi_id: string;
  request_id: string;
  sous_action: string;
  operation: "associer" | "retirer";
  target_ref: string;
  note: Generated<string>;
  created_by: string;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface PilotageDecisions {
  id: Generated<string>;
  smsi_id: string;
  source_ref: string;
  source_version: number;
  operation: string;
  step: Generated<string>;
  result: string;
  performed_on: ColumnType<Date, Date | string, Date | string>;
  note: string;
  refs: ColumnType<JsonValue, string | undefined, string>;
  snapshot: ColumnType<JsonValue, string, string>;
  generated_refs: ColumnType<JsonValue, string | undefined, string>;
  request_id: string;
  intent_hash: string;
  created_by: string;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
  terms: ColumnType<JsonValue, string | undefined, string>;
}

export interface PrisesEnCharge {
  objet_id: string;
  user_id: string;
  sujet: string;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface RecoveryCodes {
  user_id: string;
  code_hash: Buffer;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
  used_at: ColumnType<Date | null, Date | string | null, Date | string | null>;
}

export interface RegistrePerimetres {
  registre_id: string;
  smsi_id: string;
}

export interface Registres {
  id: Generated<string>;
  kind: "plan_actions" | "ecarts" | "recurrences";
  name: string;
  description: Generated<string>;
  reference_smsi_id: string;
  restricted: Generated<boolean>;
  archived: Generated<boolean>;
  par_defaut: Generated<boolean>;
  version: Generated<number>;
  created_by: string;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
  updated_by: string;
  updated_at: ColumnType<Date, Date | string | undefined, Date | string>;
  date_debut: ColumnType<Date | null, Date | string | null, Date | string | null>;
  date_fin: ColumnType<Date | null, Date | string | null, Date | string | null>;
  statut: Generated<"prevu" | "en_cours" | "termine" | "abandonne">;
  responsable: ColumnType<JsonValue | null, string | null, string | null>;
}

export interface ResponsabilitesRaci {
  smsi_id: string;
  decisions: ColumnType<JsonValue, string, string>;
  cases: ColumnType<JsonValue, string, string>;
  version: Generated<number>;
  mise_a_jour_le: ColumnType<Date, Date | string | undefined, Date | string>;
  mise_a_jour_par: string;
}

export interface Roles {
  id: string;
  name: string;
  description: Generated<string>;
  system: Generated<boolean>;
  permissions: Generated<string[]>;
  based_on: string | null;
  version: Generated<number>;
  created_by: Generated<string>;
  updated_by: Generated<string>;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
  updated_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface SchemaMigrations {
  name: string;
  applied_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface Sessions {
  id_hash: Buffer;
  user_id: string;
  csrf: string;
  mfa_ok: Generated<boolean>;
  ip: string | null;
  user_agent: Generated<string>;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
  last_seen_at: ColumnType<Date, Date | string | undefined, Date | string>;
  expires_at: ColumnType<Date, Date | string, Date | string>;
  reauth_at: ColumnType<Date | null, Date | string | null, Date | string | null>;
  par_sso: Generated<boolean>;
}

export interface Settings {
  key: string;
  value: ColumnType<JsonValue, string, string>;
  updated_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface SsoAssertionsVues {
  cle: string;
  fournisseur_id: string;
  expire_le: ColumnType<Date, Date | string, Date | string>;
}

export interface SsoFournisseurs {
  id: Generated<string>;
  type: "entra" | "keycloak" | "saml";
  libelle: string;
  actif: Generated<boolean>;
  entity_id: string;
  url_metadonnees: string | null;
  autorite_tls: string | null;
  mfa_source: "attribut" | "authn_context";
  mfa_attribut: Generated<string>;
  mfa_valeurs: string[];
  rapprochement: Generated<"nameid" | "attribut">;
  rapprochement_attribut: Generated<string>;
  sso_url: string | null;
  certificats: ColumnType<JsonValue, string | undefined, string>;
  certificat_expire_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  metadonnees_source: "url" | "import" | null;
  metadonnees_lues_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  metadonnees_signees: Generated<boolean>;
  metadonnees_empreinte: string | null;
  metadonnees_erreur: string | null;
  metadonnees_erreur_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  lecture_id: string | null;
  lecture_reclamee_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  relecture_demandee: Generated<boolean>;
  alerte_expiration: string | null;
  version: Generated<number>;
  cree_le: ColumnType<Date, Date | string | undefined, Date | string>;
  modifie_le: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface SsoRequetes {
  id: string;
  fournisseur_id: string;
  but: "connexion" | "reauth";
  retour: string;
  user_id: string | null;
  session_hash: Buffer | null;
  liaison: Buffer;
  cree_le: ColumnType<Date, Date | string | undefined, Date | string>;
  expire_le: ColumnType<Date, Date | string, Date | string>;
  consommee_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
}

export interface StateHistory {
  version: number;
  data: ColumnType<JsonValue, string, string>;
  sha256: string;
  updated_at: ColumnType<Date, Date | string, Date | string>;
  updated_by: string;
  note: Generated<string>;
  import_batch_id: number | null;
}

export interface SuiviClausierEvals {
  seq: Generated<number>;
  position: number;
  id: string | null;
  supplier: string | null;
  product: string | null;
  eval_date: string | null;
  evaluator: string | null;
  source: string | null;
  cases: ColumnType<JsonValue | null, string | null, string | null>;
  answers: ColumnType<JsonValue | null, string | null, string | null>;
  extra: ColumnType<JsonValue, string | undefined, string>;
}

export interface SuiviCriseCellules {
  seq: Generated<number>;
  position: number;
  id: string | null;
  title: string | null;
  mode: string | null;
  scenario: string | null;
  plan: string | null;
  date_start: string | null;
  date_end: string | null;
  status: string | null;
  log: ColumnType<JsonValue | null, string | null, string | null>;
  checks: ColumnType<JsonValue | null, string | null, string | null>;
  deadlines: ColumnType<JsonValue | null, string | null, string | null>;
  extra: ColumnType<JsonValue, string | undefined, string>;
}

export interface SuiviCriseContacts {
  seq: Generated<number>;
  position: number;
  created_iso: string | null;
  name: string | null;
  org: string | null;
  role: string | null;
  phone: string | null;
  phone2: string | null;
  email: string | null;
  avail: string | null;
  notes: string | null;
  is_key: boolean | null;
  extra: ColumnType<JsonValue, string | undefined, string>;
}

export interface SuiviCriseScenarios {
  seq: Generated<number>;
  position: number;
  id: string | null;
  title: string | null;
  ref: string | null;
  description: string | null;
  items: ColumnType<JsonValue | null, string | null, string | null>;
  extra: ColumnType<JsonValue, string | undefined, string>;
}

export interface SuiviDda {
  seq: Generated<number>;
  position: number;
  cle: string;
  app: string | null;
  level: string | null;
  just: string | null;
  risk: string | null;
  actions: string | null;
  docs: string | null;
  url: string | null;
  comment: string | null;
  req: string | null;
  extra: ColumnType<JsonValue, string | undefined, string>;
}

export interface SuiviFournisseurs {
  seq: Generated<number>;
  position: number;
  id: string | null;
  name: string | null;
  rattachement: string | null;
  saas: boolean | null;
  sso: string | null;
  critical: string | null;
  hds: string | null;
  contact: string | null;
  last_review: string | null;
  notes: string | null;
  controls: ColumnType<JsonValue | null, string | null, string | null>;
  certs: ColumnType<JsonValue | null, string | null, string | null>;
  created_iso: string | null;
  mfa: string | null;
  extra: ColumnType<JsonValue, string | undefined, string>;
}

export interface SuiviGroupes {
  seq: Generated<number>;
  position: number;
  id: string | null;
  ref: string | null;
  num: string | null;
  title: string | null;
  extra: ColumnType<JsonValue, string | undefined, string>;
}

export interface SuiviIaEtapes {
  seq: Generated<number>;
  position: number;
  id: string | null;
  step: number | null;
  phase: string | null;
  action: string | null;
  result: string | null;
  proof: string | null;
  iso: string | null;
  hds: string | null;
  owner: string | null;
  priority: string | null;
  status: string | null;
  progress: number | null;
  j_start: number | null;
  j_end: number | null;
  extra: ColumnType<JsonValue, string | undefined, string>;
}

export interface SuiviIaEvaluations {
  seq: Generated<number>;
  position: number;
  id: string | null;
  domain: string | null;
  scenario: string | null;
  app: string | null;
  iso: string | null;
  hds: string | null;
  measure: string | null;
  scope: string | null;
  prob: number | null;
  maturity: number | null;
  c: number | null;
  i: number | null;
  a: number | null;
  audit: number | null;
  patient: number | null;
  effort: number | null;
  dscp: string | null;
  extra: ColumnType<JsonValue, string | undefined, string>;
}

export interface SuiviIaPolitiques {
  seq: Generated<number>;
  position: number;
  id: string | null;
  policy: string | null;
  impact: string | null;
  change: string | null;
  iso: string | null;
  annex: string | null;
  hds: string | null;
  owner: string | null;
  target: string | null;
  status: string | null;
  extra: ColumnType<JsonValue, string | undefined, string>;
}

export interface SuiviIaUsages {
  seq: Generated<number>;
  position: number;
  id: string | null;
  ai_presence: string | null;
  category: string | null;
  provider: string | null;
  usecase: string | null;
  dscp: string | null;
  training: string | null;
  storage: string | null;
  authz: string | null;
  owner: string | null;
  purpose: string | null;
  remote: string | null;
  aiact: string | null;
  aipd: string | null;
  extra: ColumnType<JsonValue, string | undefined, string>;
}

export interface SuiviIncidents {
  seq: Generated<number>;
  position: number;
  id: string | null;
  detected_at: string | null;
  reporter: string | null;
  title: string | null;
  description: string | null;
  kind: string | null;
  category: string | null;
  impact: string | null;
  urgency: string | null;
  status: string | null;
  owner: string | null;
  actions: string | null;
  cause: string | null;
  resolved_at: string | null;
  retex: string | null;
  answers: ColumnType<JsonValue | null, string | null, string | null>;
  notified: ColumnType<JsonValue | null, string | null, string | null>;
  finding_id: string | null;
  created_iso: string | null;
  extra: ColumnType<JsonValue, string | undefined, string>;
  qualified_at: string | null;
}

export interface SuiviIndicateurs {
  seq: Generated<number>;
  position: number;
  id: string | null;
  name: string | null;
  obj: string | null;
  target: ColumnType<JsonValue | null, string | null, string | null>;
  action: string | null;
  last_review: string | null;
  due: string | null;
  owner: string | null;
  valeurs: ColumnType<JsonValue | null, string | null, string | null>;
  dir: string | null;
  freq: string | null;
  calc: string | null;
  auto: boolean | null;
  action_owner: string | null;
  action_due: string | null;
  category: string | null;
  source: string | null;
  extra: ColumnType<JsonValue, string | undefined, string>;
}

export interface SuiviIndicateursValeurs {
  seq: Generated<number>;
  parent_seq: number;
  position: number;
  id: string | null;
  date: string | null;
  v: number | null;
  note: string | null;
  hist: string | null;
  extra: ColumnType<JsonValue, string | undefined, string>;
}

export interface SuiviMesures {
  seq: Generated<number>;
  position: number;
  id: string | null;
  ref: string | null;
  num: string | null;
  title: string | null;
  grp: string | null;
  depth: number | null;
  afnor: ColumnType<JsonValue | null, string | null, string | null>;
  interne: ColumnType<JsonValue | null, string | null, string | null>;
  prep: string | null;
  owner: string | null;
  notes: string | null;
  rem_interne: string | null;
  extra: ColumnType<JsonValue, string | undefined, string>;
}

export interface SuiviObjectifs {
  seq: Generated<number>;
  position: number;
  id: string | null;
  name: string | null;
  due: string | null;
  owner: string | null;
  processes: ColumnType<JsonValue | null, string | null, string | null>;
  enjeux: ColumnType<JsonValue | null, string | null, string | null>;
  extra: ColumnType<JsonValue, string | undefined, string>;
}

export interface SuiviPartiesInteressees {
  seq: Generated<number>;
  position: number;
  id: string | null;
  name: string | null;
  type: string | null;
  cat: string | null;
  needs: string | null;
  req: string | null;
  addressed: string | null;
  reviewed: string | null;
  how: string | null;
  owner: string | null;
  extra: ColumnType<JsonValue, string | undefined, string>;
}

export interface SuiviPlans {
  seq: Generated<number>;
  position: number;
  id: string | null;
  type: string | null;
  title: string | null;
  kind: string | null;
  date_start: string | null;
  date_end: string | null;
  done: string | null;
  status: string | null;
  owner: string | null;
  provider: string | null;
  audience: string | null;
  notes: string | null;
  proof: string | null;
  planned: string | null;
  attended: string | null;
  duration: string | null;
  participation: string | null;
  success: string | null;
  indicator: string | null;
  items: ColumnType<JsonValue | null, string | null, string | null>;
  scope: string | null;
  auditor: string | null;
  scenario: string | null;
  systems: string | null;
  objectives: string | null;
  result: string | null;
  retex: string | null;
  findings: ColumnType<JsonValue | null, string | null, string | null>;
  pushed_at: string | null;
  created_iso: string | null;
  extra: ColumnType<JsonValue, string | undefined, string>;
}

export interface SuiviPresence {
  cle: string;
  kind: Generated<"liste" | "objet">;
  champs: Generated<string[]>;
  reste: ColumnType<JsonValue, string | undefined, string>;
}

export interface SuiviPreuves {
  seq: Generated<number>;
  position: number;
  id: string | null;
  title: string | null;
  source: string | null;
  review: string | null;
  valid_until: string | null;
  extra: ColumnType<JsonValue, string | undefined, string>;
}

export interface SuiviProcessus {
  seq: Generated<number>;
  position: number;
  id: string | null;
  name: string | null;
  owner: string | null;
  indicators: ColumnType<JsonValue | null, string | null, string | null>;
  family: string | null;
  parent: string | null;
  purpose: string | null;
  inputs: string | null;
  outputs: string | null;
  sequence: string | null;
  control_criteria: string | null;
  resources: string | null;
  evaluation: string | null;
  extra: ColumnType<JsonValue, string | undefined, string>;
}

export interface SuiviReferentielsSuivi {
  seq: Generated<number>;
  position: number;
  id: string | null;
  name: string | null;
  version: string | null;
  source: string | null;
  scope_mode: string | null;
  requirements: ColumnType<JsonValue | null, string | null, string | null>;
  objectives: ColumnType<JsonValue | null, string | null, string | null>;
  extra: ColumnType<JsonValue, string | undefined, string>;
}

export interface SuiviReglages {
  cle: string;
  valeur: ColumnType<JsonValue, string, string>;
  position: Generated<number>;
}

export interface SuiviRevues {
  seq: Generated<number>;
  position: number;
  id: string | null;
  type: string | null;
  created_iso: string | null;
  date: string | null;
  title: string | null;
  period: string | null;
  participants: string | null;
  classification: string | null;
  sections: ColumnType<JsonValue | null, string | null, string | null>;
  inputs: ColumnType<JsonValue | null, string | null, string | null>;
  decisions: ColumnType<JsonValue | null, string | null, string | null>;
  cs: ColumnType<JsonValue | null, string | null, string | null>;
  followup: string | null;
  extra: ColumnType<JsonValue, string | undefined, string>;
}

export interface SuiviRoles {
  seq: Generated<number>;
  position: number;
  id: string | null;
  created_iso: string | null;
  name: string | null;
  holder: string | null;
  deputy: string | null;
  email: string | null;
  phone: string | null;
  resp: string | null;
  refs: string | null;
  role: string | null;
  resources: string | null;
  commitment: string | null;
  extra: ColumnType<JsonValue, string | undefined, string>;
}

export interface SuiviSwot {
  seq: Generated<number>;
  position: number;
  id: string | null;
  created_iso: string | null;
  process: string | null;
  date: string | null;
  author: string | null;
  version: string | null;
  strengths: ColumnType<JsonValue | null, string | null, string | null>;
  weaknesses: ColumnType<JsonValue | null, string | null, string | null>;
  opportunities: ColumnType<JsonValue | null, string | null, string | null>;
  threats: ColumnType<JsonValue | null, string | null, string | null>;
  extra: ColumnType<JsonValue, string | undefined, string>;
}

export interface SuiviTachesRecurrentes {
  seq: Generated<number>;
  position: number;
  id: string | null;
  title: string | null;
  active: boolean | null;
  n: number | null;
  u: string | null;
  start: string | null;
  last: string | null;
  history: ColumnType<JsonValue | null, string | null, string | null>;
  extra: ColumnType<JsonValue, string | undefined, string>;
}

export interface SupCriteria {
  id: Generated<string>;
  label: string;
  description: Generated<string>;
  purposes: Generated<string[]>;
  requirement_refs: Generated<string[]>;
  version: Generated<number>;
  archived: Generated<boolean>;
  created_by: string;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
  updated_by: string;
  updated_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface SupCriterionHistory {
  id: Generated<string>;
  criterion_id: string;
  version: number;
  snapshot: ColumnType<JsonValue, string, string>;
  reason: string;
  created_by: string;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface SupCriterionLinks {
  criterion_id: string;
  supplier_id: string;
  attached_by: string;
  attached_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface SupEvaluationItems {
  id: Generated<string>;
  evaluation_id: string;
  criterion_id: string;
  criterion_version: number;
  criterion_label: string;
  requirement_refs: Generated<string[]>;
  meets: boolean | null;
  result: Generated<string>;
}

export interface SupEvaluations {
  id: Generated<string>;
  supplier_id: string;
  supplier_name: string;
  evaluated_at: ColumnType<Date, Date | string, Date | string>;
  evaluator: string;
  conclusion: Generated<string>;
  next_review_at: ColumnType<Date | null, Date | string | null, Date | string | null>;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface SupScopeLinks {
  smsi_id: string;
  supplier_id: string;
  attached_by: string;
  attached_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface TableauxDeBord {
  id: Generated<string>;
  proprietaire: string | null;
  nom: Generated<string>;
  disposition: ColumnType<JsonValue, string, string>;
  version: Generated<number>;
  updated_by: string;
  updated_at: ColumnType<Date, Date | string | undefined, Date | string>;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
  public: Generated<boolean>;
  publie_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  modele: string | null;
  surchargee: Generated<boolean>;
  chiffres_servis_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
}

export interface TableauxDeBordChoix {
  utilisateur: string;
  tableau: string;
  updated_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface TableauxDeBordOnglets {
  utilisateur: string;
  tableau: string;
  rang: number;
}

export interface TableauxDeBordPartages {
  tableau: string;
  utilisateur: string | null;
  groupe: string | null;
  created_by: string;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
  role: string | null;
}

export interface TypesProcessus {
  id: Generated<string>;
  code: string;
  label: string;
  description: Generated<string>;
  tint: Generated<"vert" | "bleu" | "violet" | "orange" | "rouge" | "gris">;
  rank: Generated<number>;
  archived: Generated<boolean>;
  created_by: Generated<string>;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
  updated_by: Generated<string>;
  updated_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface UpdateJobs {
  id: Generated<string>;
  request_id: string;
  kind: "check" | "install";
  target: string | null;
  status: Generated<"queued" | "running" | "success" | "rolled_back" | "failed" | "intervention">;
  requested_by: string;
  user_id: string | null;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
  started_at: ColumnType<Date | null, Date | string | null, Date | string | null>;
  finished_at: ColumnType<Date | null, Date | string | null, Date | string | null>;
}

export interface UserGroups {
  user_id: string;
  group_id: string;
}

export interface UserRoles {
  user_id: string;
  role_id: string;
  modules: string[] | null;
}

export interface Users {
  id: Generated<string>;
  username: string;
  display_name: Generated<string>;
  email: Generated<string>;
  password_hash: string;
  must_change_password: Generated<boolean>;
  totp_secret: Buffer | null;
  totp_pending: Buffer | null;
  totp_enabled: Generated<boolean>;
  totp_last_step: Generated<number>;
  disabled: Generated<boolean>;
  failed_logins: Generated<number>;
  locked_until: ColumnType<Date | null, Date | string | null, Date | string | null>;
  last_login_at: ColumnType<Date | null, Date | string | null, Date | string | null>;
  password_changed_at: ColumnType<Date, Date | string | undefined, Date | string>;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
  updated_at: ColumnType<Date, Date | string | undefined, Date | string>;
  version: Generated<number>;
  expires_at: ColumnType<Date | null, Date | string | null, Date | string | null>;
  preferences: ColumnType<JsonValue, string | undefined, string>;
  webauthn_user_handle: Buffer | null;
  webauthn_reenrolement: Generated<boolean>;
  mode_connexion: Generated<"local" | "sso">;
  sso_fournisseur_id: string | null;
  sso_identifiant: string | null;
}

export interface VDocuments {
  id: string | null;
  title: string | null;
  category: string | null;
  refs: string[] | null;
  tags: string[] | null;
  classification: string | null;
  filename: string | null;
  mime: string | null;
  size: number | null;
  sha256: string | null;
  current_version: number | null;
  updated_by: string | null;
  updated_at: ColumnType<Date | null, Date | string | null, Date | string | null>;
}

export interface VeilleReglementaireCollectes {
  id: Generated<string>;
  source: "cnil" | "cepd" | "eur-lex" | "anssi" | "cert-sante-actualites" | "legifrance";
  origine: "manuel" | "planifie";
  etat: Generated<"en_file" | "en_cours" | "recu" | "echec" | "expire">;
  demande_par: string;
  demande_le: ColumnType<Date, Date | string | undefined, Date | string>;
  debute_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  termine_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  lots: Generated<number>;
  elements: Generated<number>;
  ecartes: Generated<number>;
  tronque: Generated<boolean>;
  erreur: string | null;
}

export interface VeilleReglementairePublications {
  id: Generated<string>;
  source: "cnil" | "cepd" | "eur-lex" | "anssi" | "cert-sante-actualites" | "ans" | "legifrance";
  domaine: "securite" | "donnees-personnelles";
  identifiant: string;
  titre: string;
  resume: string | null;
  lien: string;
  publie_le: ColumnType<Date, Date | string, Date | string>;
  collecte_le: ColumnType<Date, Date | string | undefined, Date | string>;
  maj_le: ColumnType<Date, Date | string | undefined, Date | string>;
  statut: Generated<"a-qualifier" | "sans-objet" | "a-suivre" | "impactant">;
  qualifie_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  qualifie_par: string | null;
  version: Generated<number>;
}

export interface VeilleReglementaireSources {
  source: "cnil" | "cepd" | "eur-lex" | "anssi" | "cert-sante-actualites" | "ans" | "legifrance";
  activee: Generated<boolean>;
  frequence_heures: number | null;
  planifiee_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  derniere_reussite: ColumnType<Date | null, Date | string | null, Date | string | null>;
  dernier_essai: ColumnType<Date | null, Date | string | null, Date | string | null>;
  erreur: string | null;
  mots_cles: ColumnType<JsonValue | null, string | null, string | null>;
  version: Generated<number>;
}

export interface VulnerabilitesAdImports {
  id: Generated<string>;
  numero: number;
  date_rapport: ColumnType<Date | null, Date | string | null, Date | string | null>;
  note: number;
  progression: ColumnType<JsonValue, string, string>;
  conformes: number | null;
  points: number;
  objets: number;
  ecartes: ColumnType<JsonValue, string, string>;
  noms_conserves: Generated<boolean>;
  version: Generated<number>;
  importe_par: string;
  importe_le: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface VulnerabilitesAdObjets {
  point_id: string;
  rang: number;
  nom: string;
  nature: "utilisateur" | "service" | "groupe" | "ordinateur" | "controleur" | "gpo" | "approbation" | "autre";
}

export interface VulnerabilitesAdPoints {
  id: Generated<string>;
  import_id: string;
  identifiant: string;
  reference: string;
  type: number;
  niveau: number;
  titre: string;
  objets: number;
}

export interface VulnerabilitesAlertes {
  id: Generated<string>;
  cle: string;
  cve: string | null;
  niveau: "critique" | "simple";
  priorite: "P1" | "P2" | "P3" | "P4";
  etat: Generated<"ouverte" | "prise_en_compte" | "close">;
  titre: string;
  produit: string | null;
  faits: ColumnType<JsonValue, string, string>;
  empreinte: string;
  notifiee: Generated<boolean>;
  ouverte_le: ColumnType<Date, Date | string | undefined, Date | string>;
  critique_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  maj_le: ColumnType<Date, Date | string | undefined, Date | string>;
  prise_par: string | null;
  prise_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  close_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  motif_cloture: string | null;
  version: Generated<number>;
  updated_by: Generated<string>;
}

export interface VulnerabilitesAlhActifs {
  id: Generated<string>;
  integration_id: string;
  type: "hote" | "domaine";
  alh_id: string;
  perimetre_alh: string | null;
  statut: string | null;
  valeur: string;
  adresse: string | null;
  fai: string | null;
  asn: string | null;
  pays: string | null;
  mutualise: boolean | null;
  cdn: boolean | null;
  joignable: boolean | null;
  joignable_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  niveau: number | null;
  import_manuel: boolean | null;
  parent_alh: string | null;
  cree_alh_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  maj_alh_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  vu_numero: number;
  vu_le: ColumnType<Date, Date | string | undefined, Date | string>;
  liaisons_version: Generated<number>;
}

export interface VulnerabilitesAlhAlerteCves {
  alerte_id: string;
  cve: string;
}

export interface VulnerabilitesAlhAlertes {
  id: Generated<string>;
  integration_id: string;
  alh_id: string;
  perimetre_alh: string | null;
  type: string | null;
  criticite: string | null;
  statut: "untreated" | "in-progress" | "to-retest" | "to-reprocess" | "standbye" | "completed" | "abandoned" | "accepted-risk";
  titre: string;
  verifiee: boolean | null;
  detail: Generated<boolean>;
  cible_type: string | null;
  cible_valeur: string | null;
  cible_hote: string | null;
  cible_domaine: string | null;
  cree_alh_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  maj_alh_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  terminee_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  vu_numero: number;
  vu_le: ColumnType<Date, Date | string | undefined, Date | string>;
  defauts: ColumnType<JsonValue, string | undefined, string>;
}

export interface VulnerabilitesAlhEtat {
  integration_id: string;
  creneau: ColumnType<Date | null, Date | string | null, Date | string | null>;
  numero: Generated<number>;
  numero_complet: Generated<number>;
  complete_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  planifiee_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
}

export interface VulnerabilitesAlhLiaisonsMachines {
  id: Generated<string>;
  actif_id: string;
  machine_id: string;
  statut: "proposee" | "confirmee" | "rejetee" | "retiree";
  motif: string | null;
  origine: "proposition" | "manuelle" | "masse";
  empreinte_actif: string;
  empreinte_machine: string;
  decide_par: string | null;
  decide_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  note: Generated<string>;
  calcule_le: ColumnType<Date, Date | string | undefined, Date | string>;
  cree_le: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface VulnerabilitesAlhPerimetres {
  id: Generated<string>;
  integration_id: string;
  alh_id: string;
  nom: string;
  perimetre_id: string | null;
  vu_numero: number;
  version: Generated<number>;
  cree_le: ColumnType<Date, Date | string | undefined, Date | string>;
  maj_le: ColumnType<Date, Date | string | undefined, Date | string>;
  maj_par: string | null;
}

export interface VulnerabilitesAlhServiceAlertes {
  service_id: string;
  alerte_id: string;
}

export interface VulnerabilitesAlhServices {
  id: Generated<string>;
  integration_id: string;
  actif_id: string;
  port: number;
  protocole: string | null;
  nom: string | null;
  produit: string | null;
  version: string | null;
  editeur: string | null;
  cpe: string | null;
  statut_version: string | null;
  maj_le: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface VulnerabilitesAlhSynchronisations {
  execution_id: string;
  integration_id: string;
  numero: number;
  lots: Generated<number>;
  elements: Generated<number>;
  complete: Generated<boolean>;
}

export interface VulnerabilitesAlhTechnologieActifs {
  technologie_id: string;
  version: string;
  actif_alh: string;
  actif_type: "hote" | "domaine";
  libelle: string;
  actuel: boolean;
}

export interface VulnerabilitesAlhTechnologieCves {
  technologie_id: string;
  version: string;
  cve: string;
  titre: string | null;
  cvss: ColumnType<string | null, number | string | null, number | string | null>;
  epss: ColumnType<string | null, number | string | null, number | string | null>;
  severite: string | null;
  preuve: boolean | null;
  exploitee: boolean | null;
  publiee_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
}

export interface VulnerabilitesAlhTechnologies {
  id: Generated<string>;
  integration_id: string;
  cle: string;
  nom: string;
  editeur: string | null;
  produit: string | null;
  technologie: string | null;
  derniere: ColumnType<Date | null, Date | string | null, Date | string | null>;
  tronquee: Generated<boolean>;
  vu_numero: number;
  vu_le: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface VulnerabilitesAssistantPropositions {
  id: Generated<string>;
  conversation_id: string;
  nature: "constat" | "declaree";
  constat_id: string | null;
  rapprochement_id: string | null;
  titre: string;
  description: Generated<string>;
  echeance: ColumnType<Date | null, Date | string | null, Date | string | null>;
  reperes: Generated<number[]>;
  etat: Generated<"en_attente" | "confirmee" | "rejetee" | "retiree">;
  decided_by: Generated<string>;
  decided_at: ColumnType<Date | null, Date | string | null, Date | string | null>;
  decision_note: Generated<string>;
  action_id: string | null;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface VulnerabilitesAssistantReperes {
  conversation_id: string;
  numero: number;
  machine_id: string | null;
  cree_le: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface VulnerabilitesAssistantReperesExternes {
  conversation_id: string;
  numero: number;
  actif_id: string | null;
  cree_le: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface VulnerabilitesConstatCves {
  constat_id: string;
  cve: string;
}

export interface VulnerabilitesConstats {
  id: Generated<string>;
  integration_id: string;
  plugin_id: number;
  nom: string;
  gravite: "critique" | "elevee" | "moyenne" | "faible";
  famille: string | null;
  synopsis: string | null;
  correctif: string | null;
  cvss3_vecteur: string | null;
  cvss3_score: ColumnType<string | null, number | string | null, number | string | null>;
  vpr_score: ColumnType<string | null, number | string | null, number | string | null>;
  epss_score: ColumnType<string | null, number | string | null, number | string | null>;
  exploitable: boolean;
  exploit_libelle: string | null;
  faille_publiee_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  correctif_publie_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  fin_support_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  voir_aussi: string | null;
  cves_tronquees: Generated<boolean>;
  vu_numero: number;
  vu_le: ColumnType<Date, Date | string | undefined, Date | string>;
  cree_le: ColumnType<Date, Date | string | undefined, Date | string>;
  exploite_malware: Generated<boolean>;
  kits_exploitation: Generated<string[]>;
}

export interface VulnerabilitesCpeCopie {
  partie: "a" | "o" | "h";
  editeur: string;
  produit: string;
  version: string;
}

export interface VulnerabilitesCpeDemandes {
  id: Generated<string>;
  partie: "a" | "o" | "h";
  editeur: string;
  produit: string;
  etat: Generated<"en_file" | "en_cours" | "reussie" | "echec" | "expire">;
  demande_par: string | null;
  demande_le: ColumnType<Date, Date | string | undefined, Date | string>;
  debute_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  termine_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  erreur: string | null;
}

export interface VulnerabilitesCpeDictionnaire {
  id: Generated<number>;
  activee: Generated<boolean>;
  frequence_heures: number | null;
  planifiee_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  mode: string | null;
  avec_versions: Generated<boolean>;
  curseur: Generated<number>;
  total: number | null;
  debut_chargement: ColumnType<Date | null, Date | string | null, Date | string | null>;
  fenetre_debut: ColumnType<Date | null, Date | string | null, Date | string | null>;
  fenetre_fin: ColumnType<Date | null, Date | string | null, Date | string | null>;
  tranche_id: string | null;
  tranche_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  complet_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  a_jour_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  dernier_essai: ColumnType<Date | null, Date | string | null, Date | string | null>;
  erreur: string | null;
  copie_voulue: Generated<boolean>;
  copie_complete_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  saisie_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  version: Generated<number>;
}

export interface VulnerabilitesCpeProduits {
  partie: "a" | "o" | "h";
  editeur: string;
  produit: string;
  intitule: string | null;
  cle: string;
  cle_produit: string;
  maj_le: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface VulnerabilitesCpeVersions {
  partie: "a" | "o" | "h";
  editeur: string;
  produit: string;
  versions: string[];
  tronque: Generated<boolean>;
  obtenu_le: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface VulnerabilitesCveConsultations {
  cve: string;
  etat: "en_file" | "en_cours" | "recu" | "echec";
  jeton: Generated<string>;
  demande_le: ColumnType<Date, Date | string | undefined, Date | string>;
  debute_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  termine_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  erreur: string | null;
  cveorg: ColumnType<JsonValue | null, string | null, string | null>;
  cveorg_etat: string | null;
  nvd_etat: string | null;
  obtenu_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
}

export interface VulnerabilitesCveOuverture {
  id: Generated<number>;
  vue_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
}

export interface VulnerabilitesCveTenable {
  integration_id: string;
  cve: string;
  etat: "en_file" | "en_cours" | "recu" | "echec";
  jeton: Generated<string>;
  demande_le: ColumnType<Date, Date | string | undefined, Date | string>;
  debute_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  termine_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  erreur: string | null;
  controles: ColumnType<JsonValue, string | undefined, string>;
  tronque: Generated<boolean>;
  obtenu_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
}

export interface VulnerabilitesDepassements {
  nature: "constat" | "declaree";
  objet_id: string;
  priorite: "P1" | "P2" | "P3" | "P4";
  echeance: ColumnType<Date, Date | string, Date | string>;
  signale_le: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface VulnerabilitesDetections {
  id: Generated<string>;
  constat_id: string;
  machine_id: string;
  port: number;
  protocole: string;
  premiere_detection: ColumnType<Date | null, Date | string | null, Date | string | null>;
  derniere_detection: ColumnType<Date | null, Date | string | null, Date | string | null>;
  attenue: Generated<boolean>;
  risque_accepte: Generated<boolean>;
  risque_requalifie: Generated<boolean>;
  vu_numero: number;
  vu_le: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface VulnerabilitesGroupeMachines {
  groupe_id: string;
  machine_id: string;
  ajoute_par: string;
  ajoute_le: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface VulnerabilitesGroupes {
  id: Generated<string>;
  nom: string;
  description: Generated<string>;
  fournisseur_ref: string | null;
  version: Generated<number>;
  created_by: string;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
  updated_by: string;
  updated_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface VulnerabilitesImports {
  execution_id: string;
  integration_id: string;
  gravites: string[];
  machines_annoncees: number;
  detections_annoncees: number;
  ecartes: ColumnType<JsonValue, string, string>;
  lots: Generated<number>;
  machines: Generated<number>;
  detections: Generated<number>;
  disparues: Generated<number>;
  premier_numero: number | null;
  dernier_numero: number | null;
  maj_le: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface VulnerabilitesInstantanes {
  jour: ColumnType<Date, Date | string, Date | string>;
  debut: ColumnType<Date, Date | string | undefined, Date | string>;
  fin: ColumnType<Date | null, Date | string | null, Date | string | null>;
  etat: Generated<"en_cours" | "pris" | "echec">;
  niveau: number | null;
}

export interface VulnerabilitesInstantanesMesures {
  jour: ColumnType<Date, Date | string, Date | string>;
  portee: "global" | "perimetre" | "aucun";
  perimetre_id: string | null;
  p1: number;
  p2: number;
  p3: number;
  p4: number;
  exploitees: number;
  depassements: number;
  exceptions: number;
  corrigees_veille: number;
  machines: number;
  actifs: number;
}

export interface VulnerabilitesMachines {
  id: Generated<string>;
  integration_id: string;
  source: Generated<"tenable" | "nessus-fichier">;
  identifiant_source: string;
  uuid_source: string | null;
  nom: string | null;
  adresse: string | null;
  systeme: string | null;
  premiere_detection: ColumnType<Date | null, Date | string | null, Date | string | null>;
  derniere_detection: ColumnType<Date | null, Date | string | null, Date | string | null>;
  exposition: string | null;
  acr: ColumnType<string | null, number | string | null, number | string | null>;
  role: string | null;
  perimetre_id: string | null;
  vu_numero: number;
  version: Generated<number>;
  cree_le: ColumnType<Date, Date | string | undefined, Date | string>;
  maj_le: ColumnType<Date, Date | string | undefined, Date | string>;
  maj_par: string | null;
  depot_id: string | null;
  aes: number | null;
}

export interface VulnerabilitesProduits {
  id: Generated<string>;
  fournisseur_id: string | null;
  editeur: string;
  nom: string;
  version_produit: Generated<string>;
  cpe: string | null;
  famille: "systemes" | "reseau" | "messagerie" | "applications_metier" | "postes_de_travail" | "web";
  criticite: "faible" | "moyenne" | "elevee";
  responsable: ColumnType<JsonValue | null, string | null, string | null>;
  origine: Generated<"saisie" | "ekialis" | "tenable">;
  version: Generated<number>;
  created_by: string;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
  updated_by: string;
  updated_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface VulnerabilitesProduitsMachines {
  produit_id: string;
  machine_id: string;
  relie_par: string;
  relie_le: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface VulnerabilitesRapprochements {
  id: Generated<string>;
  produit_id: string;
  cve: string;
  statut: "rattachee" | "ecartee" | "proposee" | "confirmee" | "rejetee" | "retiree";
  motif: string | null;
  version_dans_plage: string | null;
  par_identifiant: boolean;
  empreinte_produit: string;
  empreinte_cve: string;
  version_decidee: string | null;
  decide_par: string | null;
  decide_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  note: Generated<string>;
  version: Generated<number>;
  calcule_le: ColumnType<Date, Date | string | undefined, Date | string>;
  cree_le: ColumnType<Date, Date | string | undefined, Date | string>;
  annulation_decision: string | null;
  annule_par: string | null;
  annule_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  annulation_note: Generated<string>;
}

export interface VulnerabilitesSileneConstatHotes {
  constat_id: string;
  adresse: string;
}

export interface VulnerabilitesSileneConstats {
  id: Generated<string>;
  integration_id: string;
  identifiant: string;
  controle: string;
  classe: number;
  points: ColumnType<string | null, number | string | null, number | string | null>;
  note: ColumnType<string | null, number | string | null, number | string | null>;
  vu_numero: number;
  vu_le: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface VulnerabilitesSileneEtat {
  integration_id: string;
  numero: Generated<number>;
  numero_complet: Generated<number>;
  complete_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
}

export interface VulnerabilitesSileneHotes {
  id: Generated<string>;
  integration_id: string;
  adresse: string;
  ports_ouverts: number | null;
  controles: Generated<string[]>;
  vu_numero: number;
  vu_le: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface VulnerabilitesSileneImports {
  execution_id: string;
  integration_id: string;
  numero: number;
  date_rapport: ColumnType<Date | null, Date | string | null, Date | string | null>;
  debut_rapport: string | null;
  fin_rapport: string | null;
  note: ColumnType<string | null, number | string | null, number | string | null>;
  note_reseau: ColumnType<string | null, number | string | null, number | string | null>;
  vulnreco: number | null;
  warning: number | null;
  info: number | null;
  ok: number | null;
  perimetre_domaines: Generated<string[]>;
  perimetre_plages: Generated<string[]>;
  hotes_annonces: number;
  constats_annonces: number;
  ecartes: ColumnType<JsonValue, string, string>;
  lots: Generated<number>;
  hotes: Generated<number>;
  constats: Generated<number>;
  hotes_disparus: Generated<number>;
  constats_disparus: Generated<number>;
  complet: Generated<boolean>;
  maj_le: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface VulnerabilitesSileneLignes {
  constat_id: string;
  rang: number;
  adresse: string;
  port: number | null;
  protocole: string | null;
  service: string | null;
  produit: string | null;
  nom_hote: string | null;
  type: string | null;
  echeance: string | null;
}

export interface VulnerabilitesSileneNoms {
  id: Generated<string>;
  hote_id: string;
  nom: string;
  type: "A" | "PTR" | "cert-san-dns" | "cert-subject-cn";
}

export interface VulnerabilitesSilenePerimetres {
  integration_id: string;
  perimetre_id: string | null;
  version: Generated<number>;
  maj_le: ColumnType<Date, Date | string | undefined, Date | string>;
  maj_par: string | null;
}

export interface VulnerabilitesSilenePorts {
  hote_id: string;
  port: number;
  protocole: "tcp" | "udp";
  service: string | null;
  produit: string | null;
  tunnel: string | null;
}

export interface VulnerabilitesSileneProduits {
  hote_id: string;
  rang: number;
  type: "a" | "o" | "h";
  editeur: string;
  produit: string;
  version: string | null;
}

export interface VulnerabilitesSuiviActions {
  suivi_id: string;
  action_id: string;
  cree_ici: boolean;
  relie_par: string;
  relie_le: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface VulnerabilitesSuiviHistorique {
  id: Generated<string>;
  nature: "constat" | "declaree";
  objet_id: string;
  evenement: "changement" | "action" | "proposition" | "refus" | "retrait_proposition" | "reapparition" | "expiration";
  etat_avant: string | null;
  etat_apres: "nouvelle" | "a_traiter" | "en_cours" | "corrigee" | "risque_accepte" | "non_concernee";
  note: Generated<string>;
  revue_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  auteur: string;
  auteur_id: string | null;
  cree_le: ColumnType<Date, Date | string | undefined, Date | string>;
  mesure: string | null;
  priorite: string | null;
  delai_depuis: ColumnType<Date | null, Date | string | null, Date | string | null>;
  delai_fin: ColumnType<Date | null, Date | string | null, Date | string | null>;
  delai_echeance: ColumnType<Date | null, Date | string | null, Date | string | null>;
}

export interface VulnerabilitesSuivis {
  id: Generated<string>;
  nature: "constat" | "declaree";
  constat_id: string | null;
  rapprochement_id: string | null;
  etat: Generated<"nouvelle" | "a_traiter" | "en_cours" | "corrigee" | "risque_accepte" | "non_concernee">;
  proposition: Generated<"aucune" | "a_confirmer" | "refusee">;
  absente: Generated<boolean>;
  revue_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  version: Generated<number>;
  maj_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  maj_par: string | null;
  exception_justification: string | null;
  exception_mesure: string | null;
  exception_par: string | null;
  exception_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  exception_etat_avant: string | null;
  exception_rappel_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  delai_repart_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
}

export interface VulnerabilitesSynchronisations {
  execution_id: string;
  integration_id: string;
  numero: number;
  lots: Generated<number>;
  elements: Generated<number>;
  complete: Generated<boolean>;
}

export interface VulnerabilitesTenableCorrectifConstats {
  correctif_id: string;
  constat_id: string;
}

export interface VulnerabilitesTenableCorrectifs {
  id: Generated<string>;
  integration_id: string;
  solution_id: string;
  solution: string;
  machines: number | null;
  cves: number | null;
  detections: number | null;
  vpr_score: ColumnType<string | null, number | string | null, number | string | null>;
  cvss3_score: ColumnType<string | null, number | string | null, number | string | null>;
  epss_score: ColumnType<string | null, number | string | null, number | string | null>;
  vu_numero: number;
  vu_le: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface VulnerabilitesTenableDepots {
  id: Generated<string>;
  integration_id: string;
  depot_tenable: number;
  nom: string;
  perimetre_id: string | null;
  vu_numero: number;
  version: Generated<number>;
  cree_le: ColumnType<Date, Date | string | undefined, Date | string>;
  maj_le: ColumnType<Date, Date | string | undefined, Date | string>;
  maj_par: string | null;
}

export interface VulnerabilitesTenableEtat {
  integration_id: string;
  creneau: ColumnType<Date | null, Date | string | null, Date | string | null>;
  numero: Generated<number>;
  numero_complet: Generated<number>;
  complete_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  inventaire_ok: boolean | null;
  inventaire_erreur: string | null;
  inventaire_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  planifiee_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  correctifs_numero: number | null;
}

export interface VulnerabilitesVeilleAnnonces {
  id: Generated<string>;
  source: "cloudflare-radar" | "tldrcve";
  identifiant: string;
  cves: string[];
  titre: string;
  resume: Generated<string>;
  lien: string | null;
  publie_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  gravite: string | null;
  score: ColumnType<string | null, number | string | null, number | string | null>;
  version_cvss: string | null;
  kev: boolean | null;
  critique: Generated<boolean>;
  produits_cites: Generated<string[]>;
  nature: string | null;
  verdict: string | null;
  verdict_texte: string | null;
  vu_le: ColumnType<Date, Date | string | undefined, Date | string>;
  maj_le: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface VulnerabilitesVeilleAnnoncesCollectes {
  id: Generated<string>;
  source: "cloudflare-radar" | "tldrcve";
  origine: "manuel" | "planifie";
  etat: Generated<"en_file" | "en_cours" | "recu" | "echec" | "expire">;
  demande_par: string;
  demande_le: ColumnType<Date, Date | string | undefined, Date | string>;
  debute_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  termine_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  lots: Generated<number>;
  elements: Generated<number>;
  gardes: Generated<number>;
  ecartes: Generated<number>;
  tronque: Generated<boolean>;
  erreur: string | null;
}

export interface VulnerabilitesVeilleAnnoncesSources {
  source: "cloudflare-radar" | "tldrcve";
  activee: Generated<boolean>;
  frequence_minutes: number | null;
  planifiee_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  derniere_reussite: ColumnType<Date | null, Date | string | null, Date | string | null>;
  dernier_essai: ColumnType<Date | null, Date | string | null, Date | string | null>;
  erreur: string | null;
  version: Generated<number>;
}

export interface VulnerabilitesVeilleAvis {
  id: Generated<string>;
  source: "cert-fr" | "cert-sante";
  identifiant: string;
  nature: "alerte" | "avis";
  titre: string;
  resume: Generated<string>;
  adresse: string | null;
  publie_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  cves: Generated<string[]>;
  cves_lues: Generated<boolean>;
  vu_le: ColumnType<Date, Date | string | undefined, Date | string>;
  maj_le: ColumnType<Date, Date | string | undefined, Date | string>;
  produit: string | null;
  produit_norm: string | null;
  fiche_lue_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  fiche_titre: string | null;
  fiche_exploitee: string | null;
  fiche_correctif: string | null;
  fiche_contournement: string | null;
  fiche_preuve: string | null;
  fiche_cvss31: ColumnType<string | null, number | string | null, number | string | null>;
  fiche_exploitee_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  fiche_preuve_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
}

export interface VulnerabilitesVeilleCollectes {
  id: Generated<string>;
  source: "cisa-kev" | "nvd" | "epss" | "cert-fr" | "cert-sante";
  origine: "manuel" | "planifie";
  etat: Generated<"en_file" | "en_cours" | "recu" | "echec" | "expire">;
  demande_par: string;
  demande_le: ColumnType<Date, Date | string | undefined, Date | string>;
  debute_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  termine_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  fenetre_debut: ColumnType<Date | null, Date | string | null, Date | string | null>;
  fenetre_fin: ColumnType<Date | null, Date | string | null, Date | string | null>;
  lots: Generated<number>;
  elements: Generated<number>;
  ecartes: Generated<number>;
  tronque: Generated<boolean>;
  erreur: string | null;
}

export interface VulnerabilitesVeilleCve {
  cve: string;
  description: string | null;
  publie_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  modifie_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  cvss31_score: ColumnType<string | null, number | string | null, number | string | null>;
  cvss31_vecteur: string | null;
  cvss31_gravite: string | null;
  cvss40_score: ColumnType<string | null, number | string | null, number | string | null>;
  cvss40_vecteur: string | null;
  cvss40_gravite: string | null;
  editeurs: Generated<string[]>;
  produits: Generated<string[]>;
  nvd_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  epss_score: ColumnType<string | null, number | string | null, number | string | null>;
  epss_centile: ColumnType<string | null, number | string | null, number | string | null>;
  epss_date: ColumnType<Date | null, Date | string | null, Date | string | null>;
  epss_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  kev_editeur: string | null;
  kev_produit: string | null;
  kev_nom: string | null;
  kev_description: string | null;
  kev_action: string | null;
  kev_ajout: ColumnType<Date | null, Date | string | null, Date | string | null>;
  kev_echeance: ColumnType<Date | null, Date | string | null, Date | string | null>;
  kev_rancongiciel: boolean | null;
  kev_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  avis_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  cree_le: ColumnType<Date, Date | string | undefined, Date | string>;
  maj_le: ColumnType<Date, Date | string | undefined, Date | string>;
  produits_tronques: Generated<boolean>;
}

export interface VulnerabilitesVeilleCveProduits {
  cve: string;
  rang: number;
  partie: "a" | "o" | "h";
  editeur: string;
  produit: string;
  editeur_norm: string;
  produit_norm: string;
  version: string | null;
  debut_inclus: string | null;
  debut_exclus: string | null;
  fin_inclus: string | null;
  fin_exclus: string | null;
  vulnerable: boolean;
}

export interface VulnerabilitesVeilleSources {
  source: "cisa-kev" | "nvd" | "epss" | "cert-fr" | "cert-sante";
  derniere_reussite: ColumnType<Date | null, Date | string | null, Date | string | null>;
  dernier_essai: ColumnType<Date | null, Date | string | null, Date | string | null>;
  erreur: string | null;
  creneau: ColumnType<Date | null, Date | string | null, Date | string | null>;
  fenetre_fin: ColumnType<Date | null, Date | string | null, Date | string | null>;
  frequence_heures: number | null;
  planifiee_le: ColumnType<Date | null, Date | string | null, Date | string | null>;
  version: Generated<number>;
}

export interface WallScreens {
  id: Generated<string>;
  name: string;
  modules: string[];
  activation_hash: Buffer | null;
  activation_expires: ColumnType<Date | null, Date | string | null, Date | string | null>;
  device_hash: Buffer | null;
  activated_at: ColumnType<Date | null, Date | string | null, Date | string | null>;
  expires_at: ColumnType<Date, Date | string, Date | string>;
  revoked_at: ColumnType<Date | null, Date | string | null, Date | string | null>;
  revoked_by: string | null;
  last_seen_at: ColumnType<Date | null, Date | string | null, Date | string | null>;
  last_ip: string | null;
  version: Generated<number>;
  created_by: string;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
}

export interface WebauthnChallenges {
  session_hash: Buffer;
  usage: "enrolement" | "connexion" | "reauth";
  challenge_hash: Buffer;
  expires_at: ColumnType<Date, Date | string, Date | string>;
}

export interface WebauthnCredentials {
  id: Generated<string>;
  user_id: string;
  credential_id: string;
  public_key: Buffer;
  sign_count: Generated<number>;
  transports: ColumnType<JsonValue, string | undefined, string>;
  aaguid: string;
  device_type: "singleDevice" | "multiDevice";
  backed_up: Generated<boolean>;
  label: string;
  attestation_fmt: Generated<string>;
  created_at: ColumnType<Date, Date | string | undefined, Date | string>;
  last_used_at: ColumnType<Date | null, Date | string | null, Date | string | null>;
  revoked_at: ColumnType<Date | null, Date | string | null, Date | string | null>;
  revoked_by: Generated<string>;
  suspect_at: ColumnType<Date | null, Date | string | null, Date | string | null>;
}

export interface DB {
  app_state: AppState;
  assistant_consommation: AssistantConsommation;
  assistant_conversations: AssistantConversations;
  assistant_memoire: AssistantMemoire;
  assistant_messages: AssistantMessages;
  assistant_methodes: AssistantMethodes;
  assistant_missions: AssistantMissions;
  assistant_profils: AssistantProfils;
  assistant_propositions: AssistantPropositions;
  assistant_questions: AssistantQuestions;
  assistant_reglages: AssistantReglages;
  assistant_rondes: AssistantRondes;
  audit_log: AuditLog;
  backup_jobs: BackupJobs;
  backup_policy: BackupPolicy;
  backup_worker: BackupWorker;
  business_policy_configuration: BusinessPolicyConfiguration;
  business_policy_versions: BusinessPolicyVersions;
  calendriers_plateforme: CalendriersPlateforme;
  calendriers_plateforme_journal: CalendriersPlateformeJournal;
  calendriers_plateforme_jours: CalendriersPlateformeJours;
  cfg_items: CfgItems;
  cfg_usages: CfgUsages;
  cfg_versions: CfgVersions;
  contacts_crise_comptes: ContactsCriseComptes;
  contributions_elements: ContributionsElements;
  courriel_jobs: CourrielJobs;
  dda_perimetres: DdaPerimetres;
  document_textes: DocumentTextes;
  document_versions: DocumentVersions;
  documents: Documents;
  droits_ressources: DroitsRessources;
  flux_externes: FluxExternes;
  fonction_membres: FonctionMembres;
  fonctions: Fonctions;
  fournisseurs_contacts: FournisseursContacts;
  fournisseurs_logos: FournisseursLogos;
  fournisseurs_raci: FournisseursRaci;
  grc_framework_copy_versions: GrcFrameworkCopyVersions;
  grc_framework_versions: GrcFrameworkVersions;
  grc_links: GrcLinks;
  grc_members: GrcMembers;
  grc_method_versions: GrcMethodVersions;
  grc_notifications: GrcNotifications;
  grc_object_versions: GrcObjectVersions;
  grc_objects: GrcObjects;
  grc_occurrences: GrcOccurrences;
  grc_reperes_etudes: GrcReperesEtudes;
  grc_requirement_assessments: GrcRequirementAssessments;
  grc_risk_evaluations: GrcRiskEvaluations;
  grc_scope_frameworks: GrcScopeFrameworks;
  grc_series: GrcSeries;
  grc_smsis: GrcSmsis;
  group_roles: GroupRoles;
  groups: Groups;
  import_batches: ImportBatches;
  incidents_declarations: IncidentsDeclarations;
  integration_executions: IntegrationExecutions;
  integrations: Integrations;
  journal_technique_config: JournalTechniqueConfig;
  lib_framework_promotions: LibFrameworkPromotions;
  lib_framework_versions: LibFrameworkVersions;
  lib_frameworks: LibFrameworks;
  lib_kit_ia: LibKitIa;
  links: Links;
  map_versions: MapVersions;
  maps: Maps;
  metriques: Metriques;
  metriques_releves: MetriquesReleves;
  module_activation: ModuleActivation;
  notification_portees: NotificationPortees;
  notification_reglages: NotificationReglages;
  occurrence_validations: OccurrenceValidations;
  operation_jobs: OperationJobs;
  operation_receipts: OperationReceipts;
  parcours_associations: ParcoursAssociations;
  pilotage_decisions: PilotageDecisions;
  prises_en_charge: PrisesEnCharge;
  recovery_codes: RecoveryCodes;
  registre_perimetres: RegistrePerimetres;
  registres: Registres;
  responsabilites_raci: ResponsabilitesRaci;
  roles: Roles;
  schema_migrations: SchemaMigrations;
  sessions: Sessions;
  settings: Settings;
  sso_assertions_vues: SsoAssertionsVues;
  sso_fournisseurs: SsoFournisseurs;
  sso_requetes: SsoRequetes;
  state_history: StateHistory;
  suivi_clausier_evals: SuiviClausierEvals;
  suivi_crise_cellules: SuiviCriseCellules;
  suivi_crise_contacts: SuiviCriseContacts;
  suivi_crise_scenarios: SuiviCriseScenarios;
  suivi_dda: SuiviDda;
  suivi_fournisseurs: SuiviFournisseurs;
  suivi_groupes: SuiviGroupes;
  suivi_ia_etapes: SuiviIaEtapes;
  suivi_ia_evaluations: SuiviIaEvaluations;
  suivi_ia_politiques: SuiviIaPolitiques;
  suivi_ia_usages: SuiviIaUsages;
  suivi_incidents: SuiviIncidents;
  suivi_indicateurs: SuiviIndicateurs;
  suivi_indicateurs_valeurs: SuiviIndicateursValeurs;
  suivi_mesures: SuiviMesures;
  suivi_objectifs: SuiviObjectifs;
  suivi_parties_interessees: SuiviPartiesInteressees;
  suivi_plans: SuiviPlans;
  suivi_presence: SuiviPresence;
  suivi_preuves: SuiviPreuves;
  suivi_processus: SuiviProcessus;
  suivi_referentiels_suivi: SuiviReferentielsSuivi;
  suivi_reglages: SuiviReglages;
  suivi_revues: SuiviRevues;
  suivi_roles: SuiviRoles;
  suivi_swot: SuiviSwot;
  suivi_taches_recurrentes: SuiviTachesRecurrentes;
  sup_criteria: SupCriteria;
  sup_criterion_history: SupCriterionHistory;
  sup_criterion_links: SupCriterionLinks;
  sup_evaluation_items: SupEvaluationItems;
  sup_evaluations: SupEvaluations;
  sup_scope_links: SupScopeLinks;
  tableaux_de_bord: TableauxDeBord;
  tableaux_de_bord_choix: TableauxDeBordChoix;
  tableaux_de_bord_onglets: TableauxDeBordOnglets;
  tableaux_de_bord_partages: TableauxDeBordPartages;
  types_processus: TypesProcessus;
  update_jobs: UpdateJobs;
  user_groups: UserGroups;
  user_roles: UserRoles;
  users: Users;
  v_documents: VDocuments;
  veille_reglementaire_collectes: VeilleReglementaireCollectes;
  veille_reglementaire_publications: VeilleReglementairePublications;
  veille_reglementaire_sources: VeilleReglementaireSources;
  vulnerabilites_ad_imports: VulnerabilitesAdImports;
  vulnerabilites_ad_objets: VulnerabilitesAdObjets;
  vulnerabilites_ad_points: VulnerabilitesAdPoints;
  vulnerabilites_alertes: VulnerabilitesAlertes;
  vulnerabilites_alh_actifs: VulnerabilitesAlhActifs;
  vulnerabilites_alh_alerte_cves: VulnerabilitesAlhAlerteCves;
  vulnerabilites_alh_alertes: VulnerabilitesAlhAlertes;
  vulnerabilites_alh_etat: VulnerabilitesAlhEtat;
  vulnerabilites_alh_liaisons_machines: VulnerabilitesAlhLiaisonsMachines;
  vulnerabilites_alh_perimetres: VulnerabilitesAlhPerimetres;
  vulnerabilites_alh_service_alertes: VulnerabilitesAlhServiceAlertes;
  vulnerabilites_alh_services: VulnerabilitesAlhServices;
  vulnerabilites_alh_synchronisations: VulnerabilitesAlhSynchronisations;
  vulnerabilites_alh_technologie_actifs: VulnerabilitesAlhTechnologieActifs;
  vulnerabilites_alh_technologie_cves: VulnerabilitesAlhTechnologieCves;
  vulnerabilites_alh_technologies: VulnerabilitesAlhTechnologies;
  vulnerabilites_assistant_propositions: VulnerabilitesAssistantPropositions;
  vulnerabilites_assistant_reperes: VulnerabilitesAssistantReperes;
  vulnerabilites_assistant_reperes_externes: VulnerabilitesAssistantReperesExternes;
  vulnerabilites_constat_cves: VulnerabilitesConstatCves;
  vulnerabilites_constats: VulnerabilitesConstats;
  vulnerabilites_cpe_copie: VulnerabilitesCpeCopie;
  vulnerabilites_cpe_demandes: VulnerabilitesCpeDemandes;
  vulnerabilites_cpe_dictionnaire: VulnerabilitesCpeDictionnaire;
  vulnerabilites_cpe_produits: VulnerabilitesCpeProduits;
  vulnerabilites_cpe_versions: VulnerabilitesCpeVersions;
  vulnerabilites_cve_consultations: VulnerabilitesCveConsultations;
  vulnerabilites_cve_ouverture: VulnerabilitesCveOuverture;
  vulnerabilites_cve_tenable: VulnerabilitesCveTenable;
  vulnerabilites_depassements: VulnerabilitesDepassements;
  vulnerabilites_detections: VulnerabilitesDetections;
  vulnerabilites_groupe_machines: VulnerabilitesGroupeMachines;
  vulnerabilites_groupes: VulnerabilitesGroupes;
  vulnerabilites_imports: VulnerabilitesImports;
  vulnerabilites_instantanes: VulnerabilitesInstantanes;
  vulnerabilites_instantanes_mesures: VulnerabilitesInstantanesMesures;
  vulnerabilites_machines: VulnerabilitesMachines;
  vulnerabilites_produits: VulnerabilitesProduits;
  vulnerabilites_produits_machines: VulnerabilitesProduitsMachines;
  vulnerabilites_rapprochements: VulnerabilitesRapprochements;
  vulnerabilites_silene_constat_hotes: VulnerabilitesSileneConstatHotes;
  vulnerabilites_silene_constats: VulnerabilitesSileneConstats;
  vulnerabilites_silene_etat: VulnerabilitesSileneEtat;
  vulnerabilites_silene_hotes: VulnerabilitesSileneHotes;
  vulnerabilites_silene_imports: VulnerabilitesSileneImports;
  vulnerabilites_silene_lignes: VulnerabilitesSileneLignes;
  vulnerabilites_silene_noms: VulnerabilitesSileneNoms;
  vulnerabilites_silene_perimetres: VulnerabilitesSilenePerimetres;
  vulnerabilites_silene_ports: VulnerabilitesSilenePorts;
  vulnerabilites_silene_produits: VulnerabilitesSileneProduits;
  vulnerabilites_suivi_actions: VulnerabilitesSuiviActions;
  vulnerabilites_suivi_historique: VulnerabilitesSuiviHistorique;
  vulnerabilites_suivis: VulnerabilitesSuivis;
  vulnerabilites_synchronisations: VulnerabilitesSynchronisations;
  vulnerabilites_tenable_correctif_constats: VulnerabilitesTenableCorrectifConstats;
  vulnerabilites_tenable_correctifs: VulnerabilitesTenableCorrectifs;
  vulnerabilites_tenable_depots: VulnerabilitesTenableDepots;
  vulnerabilites_tenable_etat: VulnerabilitesTenableEtat;
  vulnerabilites_veille_annonces: VulnerabilitesVeilleAnnonces;
  vulnerabilites_veille_annonces_collectes: VulnerabilitesVeilleAnnoncesCollectes;
  vulnerabilites_veille_annonces_sources: VulnerabilitesVeilleAnnoncesSources;
  vulnerabilites_veille_avis: VulnerabilitesVeilleAvis;
  vulnerabilites_veille_collectes: VulnerabilitesVeilleCollectes;
  vulnerabilites_veille_cve: VulnerabilitesVeilleCve;
  vulnerabilites_veille_cve_produits: VulnerabilitesVeilleCveProduits;
  vulnerabilites_veille_sources: VulnerabilitesVeilleSources;
  wall_screens: WallScreens;
  webauthn_challenges: WebauthnChallenges;
  webauthn_credentials: WebauthnCredentials;
}
