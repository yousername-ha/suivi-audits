import {
  ActionIcon,
  Alert,
  Anchor,
  Button,
  Card,
  Group,
  Menu,
  Modal,
  NumberInput,
  Select,
  Stack,
  Table,
  Text,
  TextInput,
  Textarea,
  Tooltip,
} from '@mantine/core';
import { APropos, DataTable, Page, PageHeader } from '@suivi/ui';
import {
  GRC_MODULES,
  type BusinessPolicy,
  type GrcKind,
  type GrcObject,
  type PilotageRecord,
  type Module,
  REPONSE_QUESTION_MAX,
  pluriel,
} from '@suivi/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { notifications } from '@mantine/notifications';
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useParams, useNavigate, useSearchParams } from 'react-router';
import { api, get } from '../api';
import { ErrorAlert } from '../components/common';
import { lectureDe } from '../components/lecture';
import { listePyramide } from '../components/selecteurs';
import { ObjectifsPerimetre } from '../pilotage/ObjectifsPerimetre';
import { useCan, useMe, useStyleVerre } from '../session';
import { Icone } from '../pilotage/swot-icones';
import { PILOTAGE_LABELS } from '../pilotage-navigation';
import { localiser } from '../navigation';
import { AideGuide } from '../components/AideGuide';
import { Overview } from '../grc/Overview';
import { Tasks } from '../grc/Tasks';
import { ObjectEditor } from '../grc/ObjectEditor';
import { ParcoursIso } from '../parcours-iso/ParcoursIso';
import { Publication } from '../grc/Publication';
import { RiskEvaluation } from '../grc/Risks';
import { RiskMap } from '../grc/RiskMap';
import { Imports } from '../grc/Imports';
import { BusinessPolicyPanel } from '../grc/BusinessPolicy';
import { Registry } from './Grc';
import { BusinessRegistry } from '../pilotage/Registry';
import { cheminRetourSur } from '../retour';
import { RecordEditor, type VueFiche } from '../pilotage/RecordEditor';
import { Decision } from '../pilotage/Decision';
import { Members } from '../pilotage/Members';
import { Bibliotheque } from '../pilotage/Bibliotheque';
import { Perimetres } from '../pilotage/Perimetres';
import { Fournisseurs } from '../pilotage/Fournisseurs';
import { CriteresFournisseurs } from '../pilotage/CriteresFournisseurs';
import { FournisseursPerimetre } from '../pilotage/FournisseursPerimetre';
import { QuiDecideQuoi } from '../pilotage/QuiDecideQuoi';
import { Journey } from '../pilotage/Journey';
import { Relations } from '../grc/Relations';
import { pilotageReport } from '../pilotage/report';
import { EtudesEbios } from '../grc/Ebios';
import { RegistreRisques } from '../grc/RegistreRisques';
import { ObjectifsProcessus } from '../pilotage/ObjectifsProcessus';
import { CartesProcessus } from '../processus/CartesProcessus';
import { Pestel, SynthesePartiesBandeau } from '../pilotage/Pestel';
import { DispositionContexte } from '../pilotage/ContexteEnBref';
import { PreparationRevue } from '../pilotage/PreparationRevue';
import { SeriesProposees } from '../pilotage/SeriesProposees';
import { PlansSmsi, requetePlans } from '../pilotage/Plans';
import { CelluleCriseVue, ContactsCrise, ScenariosCrise } from '../incidents/Crise';
import { RegistreIncidents } from '../incidents/Incidents';
import { DeclarationApplicabilite } from '../dda/Dda';
import { EvaluationsClausier } from '../pilotage/EvaluationsClausier';
import { CouvertureCycle } from '../audit/Couverture';
import { Organisation } from '../audit/Organisation';
import { Pronostic } from '../audit/Pronostic';
import { CartesPilotage, type SyntheseApi } from '../components/Synthese';

const SOCLE = '00000000-0000-4000-8000-000000000001';
/** Rubriques dont les données sont communes à toute l'organisation (registres historiques sans périmètre) : sous un autre
    périmètre, la page le dit au lieu de laisser croire que le sélecteur la filtre (BUG-062). */
const RUBRIQUES_COMMUNES = new Set([
  'audit-pronostic',
  'audit-couverture',
  'audit-deroule',
  'audit-planning',
  'audit-participants',
  'evaluations-clausier',
  'fournisseurs',
  'criteres-fournisseurs',
]);
/** Rubriques dont le contenu pose déjà l'aide « ? » de la page (AideDePage ou Explication en en-tête) : sous le style
    « Verre », les autres reçoivent l'aide qui renvoie au guide (AideGuide, critique Verre, constat F70, 11/12/2026). */
const RUBRIQUES_AVEC_AIDE = new Set([
  'perimetres',
  'parcours-iso',
  'processus',
  'objectifs',
  'indicateurs',
  'boites',
  'plans-calendrier',
  'plans-planning',
  'plans-formation',
  'plans-sensibilisation',
  'dda-iso',
  'dda-annexe-a',
  'dda-hds',
  'fournisseurs',
  'fournisseurs-perimetre',
  'imports',
  'configuration',
]);
/** Titre de la page : le libellé du menu (critique Verre, constat F56, 11/12/2026). Une rubrique qui est une vue d'une
    même page (onglet court : « Vue compacte », « Par processus »…) prend le nom de la destination du menu (« Objectifs et
    indicateurs ») ; les autres gardent leur libellé, qui est aussi celui de leur onglet. */
export function titreRubrique(section: string): string {
  const lieu = localiser('/pilotage/' + section);
  if (lieu?.rubrique.onglet) return lieu.destination.label;
  return PILOTAGE_LABELS[section] ?? 'Pilotage';
}
/** Description des rubriques de la gestion des risques (dessins validés par le RSSI le 27/11/2026), sous le titre. */
const DESCRIPTIONS_RISQUES: Record<string, string> = {
  risques: 'Risques du périmètre, appréciation, traitement et revues périodiques.',
  etudes:
    'Démarche inspirée de la méthode EBIOS Risk Manager (guide de l’ANSSI), atelier par atelier : des éléments reliés et des décisions tracées. L’outil ne délivre aucune attestation de conformité.',
  carte: 'Position des risques selon les échelles de la méthode d’appréciation du périmètre.',
};
const REGISTERS: Record<string, { kind: GrcKind; legacy?: string; description: string }> = {
  contexte: {
    kind: 'context',
    legacy: 'scope',
    description: 'Décrivez votre organisation, ses activités et le périmètre piloté.',
  },
  parties: {
    kind: 'stakeholder',
    legacy: 'interested',
    description: 'Identifiez les acteurs, leurs besoins et les exigences pertinentes.',
  },
  swot: {
    kind: 'swot',
    legacy: 'swots',
    description: 'Rassemblez les forces, faiblesses, opportunités et menaces de vos processus.',
  },
  responsabilites: {
    kind: 'governance',
    legacy: 'roles',
    description: 'Attribuez les responsabilités, décisions et moyens.',
  },
  processus: {
    kind: 'process',
    legacy: 'processes',
    description: 'Les processus relient activités, objectifs, risques et référentiels.',
  },
  objectifs: {
    kind: 'objective',
    legacy: 'objectives',
    description: 'Fixez les résultats attendus et leurs échéances.',
  },
  indicateurs: {
    kind: 'indicator',
    legacy: 'indicators',
    description: 'Suivez les résultats avec des valeurs réellement mesurées.',
  },
  // 7.6.1 : vue « Boîtes de pilotage » des objectifs et indicateurs, devenue un onglet de la page (rubrique à part entière).
  boites: {
    kind: 'process',
    legacy: 'processes',
    description: 'Par processus : ses objectifs, ses indicateurs et ses actions, réunis dans une boîte.',
  },
  applicabilite: {
    kind: 'soa',
    legacy: 'dda',
    description:
      'Déclaration d’applicabilité : clauses ISO 27001, Annexe A et HDS de l’outil de suivi, puis vos justifications propres.',
  },
  mesures: { kind: 'measure', description: 'Suivez la mise en œuvre des mesures et leurs justificatifs.' },
  amelioration: {
    kind: 'nonconformity',
    description: 'Analysez les constats, suivez les actions et vérifiez leur efficacité avant clôture.',
  },
  preuves: {
    kind: 'evidence',
    legacy: 'evidences',
    description: 'Réutilisez vos documents et conservez la version exacte examinée.',
  },
  controles: {
    kind: 'control',
    description: 'Définissez les contrôles, leur échéance et leurs critères, puis enregistrez les résultats.',
  },
  continuite: {
    kind: 'continuity_plan',
    description: 'Préparez vos stratégies et procédures de continuité ou de reprise de vos activités.',
  },
  exercices: {
    kind: 'continuity_exercise',
    description: 'Planifiez les exercices, enregistrez leurs résultats et suivez les améliorations du RETEX.',
  },
  audits: { kind: 'audit', description: 'Préparez les audits internes et reliez leurs constats, preuves et actions.' },
  revues: {
    kind: 'management_review',
    legacy: 'reviews',
    description: 'Préparez les résultats à examiner et conservez les décisions de la direction.',
  },
};
function ColonnesRoles({ children }: { children: ReactNode }) {
  return <div className="rolev-page">{children}</div>;
}

export function PilotagePage() {
  return (
    <Modal.Stack>
      <ContenuPilotage />
    </Modal.Stack>
  );
}

function ContenuPilotage() {
  const { section = 'synthese' } = useParams(),
    can = useCan(),
    verre = useMe().appearance.style === 'verre',
    navigate = useNavigate(),
    [params, setParams] = useSearchParams();
  // `?perimetre=<id>` (lien d'une carte de périmètre) l'emporte sur le dernier choix mémorisé.
  const perimetreUrl = params.get('perimetre');
  const [selected, setSelected] = useState<string | null>(() => {
      if (perimetreUrl) return perimetreUrl;
      try {
        return sessionStorage.getItem('pilotage-scope');
      } catch {
        return null;
      }
    }),
    [editing, setEditing] = useState<GrcObject | null>(null),
    [kind, setKind] = useState<GrcKind>('context'),
    [vue, setVue] = useState<VueFiche | undefined>(undefined),
    [opened, setOpened] = useState(false),
    [evaluation, setEvaluation] = useState<GrcObject | null>(null),
    [relation, setRelation] = useState<string | null>(null),
    [decision, setDecision] = useState<{
      object: GrcObject;
      operation: PilotageRecord['operation'];
      step?: string;
    } | null>(null),
    [schedule, setSchedule] = useState<GrcObject | null>(null),
    [initial, setInitial] = useState<Record<string, unknown> | undefined>(undefined),
    [preset, setPreset] = useState<{ name?: string; data?: Record<string, unknown> } | undefined>(undefined);
  useEffect(() => {
    if (perimetreUrl) setSelected(perimetreUrl);
  }, [perimetreUrl]);
  const scopes = useQuery({
    queryKey: ['grc', 'smsis'],
    queryFn: () => get<{ id: string; name: string; parentId: string | null }[]>('/api/grc/smsis'),
  });
  const smsi =
    scopes.data?.find((s) => s.id === selected)?.id ??
    scopes.data?.find((s) => s.id === '00000000-0000-4000-8000-000000000001')?.id ??
    scopes.data?.[0]?.id;
  const policy = useQuery({
    queryKey: ['grc', smsi, 'policy'],
    queryFn: () => get<{ definition: BusinessPolicy }>(`/api/grc/${smsi}/policy`),
    enabled: !!smsi,
  });
  const chooseScope = (v: string | null) => {
    setSelected(v);
    try {
      if (v) sessionStorage.setItem('pilotage-scope', v);
      else sessionStorage.removeItem('pilotage-scope');
    } catch {
      /* Stockage facultatif : le choix reste actif en mémoire. */
    }
    setOpened(false);
    setDecision(null);
    setEvaluation(null);
    setRelation(null);
    setSchedule(null);
  };
  const config = REGISTERS[section];
  const open = (o: GrcObject, cible?: VueFiche) => {
    setEditing(o);
    setKind(o.kind);
    setVue(cible);
    setOpened(true);
  };
  // Ouverture contextuelle (`?ouvrir=<fiche>`) depuis une autre page ; `?retour=` garde le chemin d'origine.
  const retour = cheminRetourSur(params.get('retour'));
  const ouvrirId = params.get('ouvrir');
  const dejaOuverte = useRef<string | null>(null);
  useEffect(() => {
    if (!ouvrirId || !smsi || !policy.data || dejaOuverte.current === ouvrirId) return;
    dejaOuverte.current = ouvrirId;
    get<GrcObject>(`/api/grc/${smsi}/objects/${encodeURIComponent(ouvrirId)}`)
      .then((o) => open(o))
      .catch(() =>
        notifications.show({ color: 'red', message: 'Fiche introuvable ou non accessible dans le périmètre affiché.' }),
      )
      .finally(() =>
        setParams(
          (p) => {
            p.delete('ouvrir');
            return p;
          },
          { replace: true },
        ),
      );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ouvrirId, smsi, policy.data]);
  const create = (k: GrcKind, init?: Record<string, unknown>) => {
    setEditing(null);
    setKind(k);
    setVue(undefined);
    setInitial(init);
    setPreset(undefined);
    setOpened(true);
  };
  /** Fiche préparée (série proposée, par exemple) : intitulé et valeurs préremplis, à compléter avant enregistrement. */
  const createPreset = (k: GrcKind, name: string, data: Record<string, unknown>) => {
    setEditing(null);
    setKind(k);
    setVue(undefined);
    setInitial(undefined);
    setPreset({ name, data });
    setOpened(true);
  };
  /** Risque du registre issu d'une étude EBIOS RM : intitulé, étude et scénario préremplis. */
  const createRisk = (name: string, data: Record<string, unknown>) => {
    setEditing(null);
    setKind('risk');
    setVue(undefined);
    setInitial(undefined);
    setPreset({ name, data });
    setOpened(true);
  };
  const decide = (o: GrcObject, operation: PilotageRecord['operation'], step?: string) =>
    setDecision({ object: o, operation, step });
  const allowed =
    !config ||
    can(
      (
        { nonconformity: 'ecarts', evidence: 'documents', measure: 'audit', audit: 'plan_audit' } as Record<
          string,
          Module
        >
      )[config.kind] ?? 'pilotage',
      'lire',
    );
  // Pyramide des périmètres : retrait par niveau (critique Verre, constat F64, 11/12/2026).
  const selecteurPerimetre = (scopes.data?.length ?? 0) > 1 && (
    <Select
      className="selecteur-perimetre"
      allowDeselect={false}
      label="Périmètre affiché"
      {...listePyramide(scopes.data!)}
      value={smsi ?? null}
      onChange={chooseScope}
    />
  );
  const DispositionRegistre = verre && section === 'responsabilites' ? ColonnesRoles : Fragment;
  // SWOT, style « Verre » (décision du RSSI du 28/11/2026) : le bouton d'ajout d'une analyse quitte la vue compacte pour
  // l'en-tête de la page, en bouton principal violet ; mêmes droits que le registre (module des analyses). Autres styles
  // inchangés. Libellé « Ajouter une analyse SWOT » (décision du RSSI du 09/12/2026).
  const nouvelleAnalyse = verre &&
    section === 'swot' &&
    allowed &&
    !!smsi &&
    !!policy.data &&
    can(GRC_MODULES.swot, 'modifier') && (
      <Button variant="filled" leftSection={<Icone nom="plus" />} onClick={() => create('swot')}>
        Ajouter une analyse SWOT
      </Button>
    );
  /* Une seule alerte de lecture par écran (finition du 06/12/2026, tous styles) : les indicateurs d'amélioration et le plan
     d'exercices, lus au-dessus du registre, n'affichent pas leur propre erreur ; elle rejoint l'alerte du registre, dont le
     bouton « Réessayer » relance aussi ces lectures (même requête, même cache). */
  const affiche = allowed && !!smsi && !!policy.data && !!config;
  const indicateurs = useQuery({
    ...requeteIndicateursAmelioration(smsi ?? ''),
    enabled: affiche && section === 'amelioration',
  });
  const plansExercices = useQuery({ ...requetePlans(smsi), enabled: affiche && section === 'exercices' });
  const lecturesAnnexes =
    section === 'amelioration'
      ? [lectureDe('Les indicateurs d’amélioration n’ont pas pu être lus.', indicateurs)]
      : section === 'exercices'
        ? [lectureDe('Le plan d’exercices n’a pas pu être lu.', plansExercices)]
        : [];
  return (
    <Page>
      <PageHeader
        title={titreRubrique(section)}
        description={
          verre && ['objectifs', 'indicateurs', 'processus', 'boites', 'revues', 'risques', 'etudes'].includes(section)
            ? undefined
            : (config?.description ?? DESCRIPTIONS_RISQUES[section])
        }
        actions={
          (selecteurPerimetre || nouvelleAnalyse) && (
            <>
              {selecteurPerimetre}
              {nouvelleAnalyse}
            </>
          )
        }
      />
      {verre && !RUBRIQUES_AVEC_AIDE.has(section) && <AideGuide chemin={'/pilotage/' + section} />}
      <Stack>
        {retour && (
          <Anchor component={Link} to={retour}>
            ← Retour à la page précédente
          </Anchor>
        )}
        {section === 'configuration' && !retour && (
          <Anchor component={Link} to="/plateforme">
            ← Plateforme
          </Anchor>
        )}
        <ErrorAlert error={scopes.error ?? policy.error} />
        {!allowed && <Text>Vous ne disposez pas du droit de consulter cette rubrique.</Text>}
        {allowed && smsi && smsi !== SOCLE && RUBRIQUES_COMMUNES.has(section) && (
          <Alert color="blue" role="note">
            Cette rubrique est commune à toute l’organisation : elle n’est pas filtrée par le périmètre affiché, et ce
            que vous y modifiez vaut pour tous les périmètres.
          </Alert>
        )}
        {allowed && smsi && policy.data && (
          <>
            {config && (
              <>
                {section === 'amelioration' && <ImprovementIndicators smsi={smsi} />}
                {section === 'parties' && !verre && <SynthesePartiesBandeau smsi={smsi} />}
                {section === 'revues' && (
                  <PreparationRevue smsi={smsi} onCreer={(initial) => create('management_review', initial)} />
                )}
                {/* 7.6.1 : une rubrique par vue (onglets de la page), la vue compacte par défaut. */}
                {section === 'processus' && <ObjectifsProcessus smsi={smsi} vue="processus" />}
                {section === 'objectifs' && <ObjectifsProcessus smsi={smsi} vue="objectif" />}
                {section === 'indicateurs' && <ObjectifsProcessus smsi={smsi} vue="compacte" />}
                {section === 'boites' && <ObjectifsProcessus smsi={smsi} vue="boites" />}
                {section === 'audits' && can('pilotage', 'lire') && <PlansSmsi vue="audit" smsi={smsi} />}
                {section === 'exercices' && <PlansSmsi vue="exo" smsi={smsi} lectureSignaleeAilleurs />}
                <DispositionRegistre>
                  {!['processus', 'objectifs', 'indicateurs', 'boites'].includes(section) && (
                    <DispositionContexte actif={section === 'contexte'} smsi={smsi}>
                      <BusinessRegistry
                        key={smsi + section}
                        smsi={smsi}
                        kind={config.kind}
                        legacyKey={config.legacy}
                        onOpen={open}
                        onCreate={create}
                        onDecision={decide}
                        onSchedule={setSchedule}
                        lecturesAnnexes={lecturesAnnexes}
                      />
                    </DispositionContexte>
                  )}
                  {/* « Qui décide quoi » (ADR 0115) : matrice RACI des décisions, à droite du registre en style Verre. */}
                  {section === 'responsabilites' && <QuiDecideQuoi key={smsi} smsi={smsi} />}
                </DispositionRegistre>
                {['continuite', 'exercices', 'preuves', 'controles', 'amelioration', 'revues'].includes(section) &&
                  can('import_export', 'exporter') && <ExportRegister smsi={smsi} kind={config.kind} />}
              </>
            )}
            {section === 'processus-cartes' && <CartesProcessus key={smsi} smsi={smsi} />}
            {section === 'parcours-iso' && <ParcoursIso key={smsi} smsi={smsi} />}
            {section === 'synthese' && (
              <Stack className={verre ? 'sp-pilotage' : undefined}>
                {verre ? (
                  <Group justify="center" className="vb-liens">
                    <Link to="/pilotage/parcours-iso">Parcours guidés</Link>
                    <Link to="/pilotage/actions">Actions</Link>
                    <Link to="/pilotage/bibliotheque">Référentiels</Link>
                  </Group>
                ) : (
                  <Card withBorder>
                    <Stack>
                      <Text className="texte-titre">Vos travaux de pilotage</Text>
                      <Text>
                        Commencez par vos référentiels et votre contexte, ou reprenez les actions et contrôles en cours.
                        Les parcours guidés (ISO 27001 / HDS, ou par démarche qualité, sécurité ou intégrée) vous
                        accompagnent étape par étape.
                      </Text>
                      <Group>
                        <Button component={Link} to="/pilotage/parcours-iso">
                          Ouvrir les parcours guidés
                        </Button>
                        <Button component={Link} to="/pilotage/actions" variant="light">
                          Voir les actions
                        </Button>
                        <Button component={Link} to="/pilotage/bibliotheque" variant="default">
                          Voir les référentiels
                        </Button>
                      </Group>
                    </Stack>
                  </Card>
                )}
                {smsi === '00000000-0000-4000-8000-000000000001' ? (
                  <TableauPilotage smsi={smsi} />
                ) : (
                  <ObjectifsPerimetre smsi={smsi} />
                )}
                <Overview smsi={smsi} />
              </Stack>
            )}
            {section === 'parcours' && (
              <Journey
                smsi={smsi}
                onCreate={() => create('journey')}
                onOpen={open}
                onValidate={(o, step) => decide(o, 'step_validation', step)}
              />
            )}
            {['actions', 'recurrences'].includes(section) && can('ecarts', 'lire') && (
              <>
                <Tasks
                  outils={
                    can('ecarts', 'modifier') &&
                    (verre ? (
                      // Style « Verre » : un seul bouton rond « + », qui propose les deux ajouts, celui de la vue en tête
                      // (critique Verre, constat F71, 11/12/2026).
                      <Menu position="bottom-end" withinPortal={false}>
                        <Menu.Target>
                          <Tooltip label="Ajouter" withArrow>
                            <ActionIcon variant="default" size="lg" className="outil-rond" aria-label="Ajouter">
                              <span aria-hidden="true">+</span>
                            </ActionIcon>
                          </Tooltip>
                        </Menu.Target>
                        <Menu.Dropdown>
                          <Menu.Item onClick={() => create(section === 'recurrences' ? 'task_series' : 'action')}>
                            {section === 'recurrences' ? 'Ajouter une tâche récurrente' : 'Ajouter une action'}
                          </Menu.Item>
                          <Menu.Item onClick={() => create(section === 'recurrences' ? 'action' : 'task_series')}>
                            {section === 'recurrences' ? 'Ajouter une action' : 'Ajouter une tâche récurrente'}
                          </Menu.Item>
                        </Menu.Dropdown>
                      </Menu>
                    ) : (
                      // Un seul bouton « Ajouter » au bout de la barre, qui propose l'action ou la tâche récurrente
                      // (critique Verre, constat F71, 11/12/2026) ; libellés verbe et objet dans le menu.
                      <Menu position="bottom-end">
                        <Menu.Target>
                          <Button rightSection={<span aria-hidden="true">▾</span>}>Ajouter</Button>
                        </Menu.Target>
                        <Menu.Dropdown>
                          <Menu.Item onClick={() => create(section === 'recurrences' ? 'task_series' : 'action')}>
                            {section === 'recurrences' ? 'Ajouter une tâche récurrente' : 'Ajouter une action'}
                          </Menu.Item>
                          <Menu.Item onClick={() => create(section === 'recurrences' ? 'action' : 'task_series')}>
                            {section === 'recurrences' ? 'Ajouter une action' : 'Ajouter une tâche récurrente'}
                          </Menu.Item>
                        </Menu.Dropdown>
                      </Menu>
                    ))
                  }
                  key={smsi + section}
                  smsi={smsi}
                  policy={policy.data.definition}
                  onOpen={open}
                  occurrences={section === 'recurrences'}
                />
                {section === 'recurrences' && can('ecarts', 'modifier') && (
                  <SeriesProposees onPreparer={(name, data) => createPreset('task_series', name, data)} />
                )}
                {section === 'recurrences' && (
                  <Registry
                    smsi={smsi}
                    fixedKind="task_series"
                    onOpen={open}
                    onEvaluation={setEvaluation}
                    onRelation={setRelation}
                  />
                )}
              </>
            )}
            {section === 'risques' && can('pilotage', 'lire') && (
              <>
                {!verre && (
                  <Group>
                    <Anchor component={Link} to="/pilotage/configuration">
                      Choisir ou adapter la méthode d’appréciation
                    </Anchor>
                  </Group>
                )}
                <RegistreRisques
                  ajout={
                    <Group gap="sm">
                      {verre && (
                        <Anchor component={Link} to="/pilotage/configuration" size="sm">
                          Méthode d’appréciation
                        </Anchor>
                      )}
                      {can('pilotage', 'modifier') && <Button onClick={() => create('risk')}>Ajouter un risque</Button>}
                    </Group>
                  }
                  key={smsi}
                  smsi={smsi}
                  onOpen={open}
                  onEvaluation={setEvaluation}
                  onAcceptation={(o) => decide(o, 'risk_acceptance')}
                  onRelation={setRelation}
                  onAjouterTraitement={(risqueId) => create('treatment', { riskRefs: ['object:' + risqueId] })}
                />
              </>
            )}
            {section === 'etudes' && can('pilotage', 'lire') && (
              <EtudesEbios
                key={smsi}
                smsi={smsi}
                onOpen={open}
                onCreate={create}
                onCreateRisk={createRisk}
                onDecision={decide}
              />
            )}
            {section === 'carte' && can('cartographie', 'lire') && can('pilotage', 'lire') && (
              <RiskMap smsi={smsi} onOpen={open} />
            )}
            {section === 'pestel' && can('pilotage', 'lire') && <Pestel smsi={smsi} />}
            {section === 'dda-iso' && can('audit', 'lire') && <DeclarationApplicabilite reference="ISO" smsi={smsi} />}
            {section === 'dda-annexe-a' && can('audit', 'lire') && (
              <DeclarationApplicabilite reference="A" smsi={smsi} />
            )}
            {section === 'dda-hds' && can('audit', 'lire') && <DeclarationApplicabilite reference="HDS" smsi={smsi} />}
            {section === 'crise-cellule' && can('incidents', 'lire') && <CelluleCriseVue smsi={smsi} />}
            {section === 'crise-contacts' && can('incidents', 'lire') && <ContactsCrise smsi={smsi} />}
            {section === 'crise-scenarios' && can('incidents', 'lire') && <ScenariosCrise smsi={smsi} />}
            {section === 'incidents-registre' && can('incidents', 'lire') && <RegistreIncidents smsi={smsi} />}
            {section === 'evaluations-clausier' && can('fournisseurs', 'lire') && <EvaluationsClausier />}
            {section === 'audit-pronostic' && can('audit', 'lire') && <Pronostic />}
            {section === 'audit-couverture' && can('audit', 'lire') && <CouvertureCycle />}
            {section === 'audit-deroule' && can('plan_audit', 'lire') && <Organisation vue="deroule" />}
            {section === 'audit-planning' && can('plan_audit', 'lire') && <Organisation vue="planning" />}
            {section === 'audit-participants' && can('plan_audit', 'lire') && <Organisation vue="participants" />}
            {section === 'plans-calendrier' && can('pilotage', 'lire') && <PlansSmsi vue="calendrier" smsi={smsi} />}
            {section === 'plans-planning' && can('pilotage', 'lire') && <PlansSmsi vue="planning" smsi={smsi} />}
            {section === 'plans-formation' && can('pilotage', 'lire') && <PlansSmsi vue="formation" smsi={smsi} />}
            {section === 'plans-sensibilisation' && can('pilotage', 'lire') && <PlansSmsi vue="sensi" smsi={smsi} />}
            {section === 'imports' && can('import_export', 'lire') && <Imports smsi={smsi} />}
            {section === 'configuration' && can('pilotage', 'lire') && (
              <>
                <Text>Paramètres réservés aux personnes qui configurent les méthodes et les règles de gestion.</Text>
                <Publication smsi={smsi} type="methods" />
                {can('administration', 'lire') && <BusinessPolicyPanel smsi={smsi} />}
                {can('pilotage', 'administrer') && smsi !== '00000000-0000-4000-8000-000000000001' && (
                  <Card withBorder>
                    <Stack>
                      <Text className="texte-titre">Accès au périmètre existant</Text>
                      <Members smsi={smsi} />
                    </Stack>
                  </Card>
                )}
              </>
            )}
            {section === 'bibliotheque' && can('conformite', 'lire') && <Bibliotheque smsi={smsi} />}
            {section === 'fournisseurs' && can('fournisseurs', 'lire') && <Fournisseurs />}
            {section === 'criteres-fournisseurs' && can('fournisseurs', 'lire') && <CriteresFournisseurs />}
            {section === 'fournisseurs-perimetre' && can('fournisseurs', 'lire') && smsi && (
              <FournisseursPerimetre smsi={smsi} />
            )}
            {section === 'perimetres' && can('pilotage', 'lire') && (
              <Perimetres
                affiche={smsi}
                onChoisir={(id) => {
                  chooseScope(id);
                  navigate('/pilotage/synthese');
                }}
              />
            )}
            {section === 'rappels' && <Reminders smsi={smsi} onOpen={open} />}
            {!config && !PILOTAGE_LABELS[section] && <Text>Rubrique introuvable. Utilisez le menu Pilotage.</Text>}
            {['action', 'task_series', 'risk'].includes(kind) ? (
              <ObjectEditor
                key={editing?.id ?? kind + smsi}
                smsi={editing && !editing.id.startsWith('legacy:') ? editing.smsiId : smsi}
                policy={policy.data.definition}
                kind={kind}
                object={editing}
                opened={opened}
                onClose={() => setOpened(false)}
                preset={preset}
                onOpenObject={open}
              />
            ) : (
              <RecordEditor
                key={editing?.id ?? kind + smsi}
                smsi={editing && !editing.id.startsWith('legacy:') ? editing.smsiId : smsi}
                policy={policy.data.definition}
                kind={kind}
                object={editing}
                opened={opened}
                onClose={() => setOpened(false)}
                initial={initial}
                vue={vue}
              />
            )}
            <RiskEvaluation smsi={smsi} risk={evaluation} onClose={() => setEvaluation(null)} />
            <Decision
              smsi={decision?.object && !decision.object.id.startsWith('legacy:') ? decision.object.smsiId : smsi}
              object={decision?.object ?? null}
              operation={decision?.operation ?? 'proof_review'}
              step={decision?.step}
              onClose={() => setDecision(null)}
            />
            <ControlSchedule smsi={smsi} object={schedule} onClose={() => setSchedule(null)} />
            <Modal opened={!!relation} onClose={() => setRelation(null)} title="Liens et justificatifs">
              {relation && <Relations smsi={smsi} source={relation} />}
            </Modal>
          </>
        )}
        {scopes.data && !smsi && <Text>Aucun périmètre accessible. Contactez votre administrateur.</Text>}
      </Stack>
    </Page>
  );
}
/** Indicateurs, écarts, conformité et plans de l'outil de suivi (périmètre de l'instance), selon les droits. */
function TableauPilotage({ smsi }: { smsi: string }) {
  const verre = useStyleVerre();
  const can = useCan();
  const q = useQuery({ queryKey: ['synthese'], queryFn: () => get<SyntheseApi>('/api/mur/synthese') });
  return (
    <>
      <ErrorAlert error={q.error} />
      {q.data && (
        <CartesPilotage
          verre={verre}
          liens={verre ? { pilotage: can('pilotage', 'lire'), ecarts: can('ecarts', 'lire') } : undefined}
          s={q.data}
          objectifs={<ObjectifsPerimetre smsi={smsi} integre />}
        />
      )}
      {/* Sans carte d'indicateurs (droits, lecture en échec), les objectifs gardent leur propre carte. */}
      {!q.isPending && !q.data?.indicateurs && <ObjectifsPerimetre smsi={smsi} />}
    </>
  );
}
/** Lecture des indicateurs d'amélioration, partagée par le bloc d'indicateurs et l'alerte du registre (même cache). */
function requeteIndicateursAmelioration(smsi: string) {
  return {
    queryKey: ['grc', smsi, 'improvement-indicators'],
    queryFn: () =>
      get<{
        tasks: { total: number; closed: number; overdue: number };
        findings: number;
        closed: number;
        effective: number;
        verified: number;
        meanDays: number | null;
        durationSamples: number;
        repeatedCauses: { cause: string; count: number }[];
        note: string;
      }>(`/api/grc/${smsi}/pilotage/improvement-indicators`),
  };
}
/** Indicateurs d'amélioration. Leur erreur de lecture est affichée par l'alerte unique du registre des constats, placé
    dessous (finition du 06/12/2026) : rien ici tant qu'ils ne sont pas lus. */
function ImprovementIndicators({ smsi }: { smsi: string }) {
  // Style « Verre » (décision du RSSI du 02/12/2026) : la note sur les délais devient l'aide « ? » de la tuile du délai.
  const verre = useStyleVerre();
  const q = useQuery(requeteIndicateursAmelioration(smsi));
  return (
    <Stack>
      {q.data && (
        <>
          <div className="grc-dashboard-grid">
            <Card withBorder>
              <Text className="texte-fort">Actions</Text>
              <Text>
                {q.data.tasks.total - q.data.tasks.closed} ouvertes · {q.data.tasks.closed} closes ·{' '}
                {q.data.tasks.overdue} en retard
              </Text>
            </Card>
            <Card withBorder>
              <Text className="texte-fort">Constats</Text>
              <Text>
                {q.data.findings} au total · {q.data.closed} clos
              </Text>
            </Card>
            <Card withBorder>
              <Text className="texte-fort">Efficacité vérifiée</Text>
              <Text>
                {pluriel(q.data.effective, 'résultat positif', 'résultats positifs')} sur{' '}
                {pluriel(q.data.verified, 'vérification renseignée', 'vérifications renseignées')}
              </Text>
            </Card>
            <Card withBorder>
              {verre ? (
                <Group gap="xs" wrap="nowrap" justify="space-between">
                  <Text className="texte-fort">Délai moyen de traitement</Text>
                  <APropos label="Précisions sur les délais">{q.data.note}</APropos>
                </Group>
              ) : (
                <Text className="texte-fort">Délai moyen de traitement</Text>
              )}
              <Text>
                {q.data.meanDays === null
                  ? 'Dates insuffisantes'
                  : q.data.meanDays.toFixed(1) + ' jours · ' + q.data.durationSamples + ' constats datés'}
              </Text>
            </Card>
          </div>
          {q.data.repeatedCauses.map((c) => (
            <Text key={c.cause}>
              Cause récurrente : {c.cause} · {pluriel(c.count, 'constat')}
            </Text>
          ))}
          {!verre && <Text size="sm">{q.data.note}</Text>}
        </>
      )}
    </Stack>
  );
}
function ControlSchedule({ smsi, object, onClose }: { smsi: string; object: GrcObject | null; onClose: () => void }) {
  const qc = useQueryClient(),
    [start, setStart] = useState(new Date().toLocaleDateString('sv-SE')),
    [unit, setUnit] = useState('month'),
    [interval, setInterval] = useState(1),
    [error, setError] = useState<unknown>(null),
    [saving, setSaving] = useState(false);
  return (
    <Modal opened={!!object} onClose={onClose} title="Planifier les répétitions du contrôle">
      <Stack>
        <Text>{object?.name}</Text>
        <TextInput
          label="Première échéance"
          type="date"
          value={start}
          onChange={(e) => setStart(e.currentTarget.value)}
        />
        <Select
          allowDeselect={false}
          label="Unité de récurrence"
          data={[
            { value: 'day', label: 'Jour' },
            { value: 'week', label: 'Semaine' },
            { value: 'month', label: 'Mois' },
            { value: 'year', label: 'Année' },
          ]}
          value={unit}
          onChange={(v) => setUnit(v ?? 'month')}
        />
        <NumberInput label="Tous les" min={1} max={365} value={interval} onChange={(v) => setInterval(Number(v))} />
        <Text>
          Une action sera générée à chaque échéance. Réalisez ensuite le contrôle depuis son registre pour enregistrer
          le résultat et les preuves.
        </Text>
        <ErrorAlert error={error} />
        <Button
          loading={saving}
          onClick={async () => {
            if (!object) return;
            setSaving(true);
            try {
              await api('POST', `/api/grc/${smsi}/pilotage/controls/${object.id}/schedule`, {
                ifMatch: object.version,
                body: {
                  recurrence: {
                    start,
                    time: '09:00',
                    timezone: 'Europe/Paris',
                    unit,
                    interval,
                    until: null,
                    count: null,
                    reminderDays: 7,
                    active: true,
                  },
                },
              });
              await qc.invalidateQueries({ queryKey: ['grc', smsi] });
              onClose();
            } catch (e) {
              setError(e);
            } finally {
              setSaving(false);
            }
          }}
        >
          Confirmer la planification
        </Button>
      </Stack>
    </Modal>
  );
}
function Reminders({ smsi, onOpen }: { smsi: string; onOpen: (o: GrcObject) => void }) {
  const qc = useQueryClient(),
    [error, setError] = useState<unknown>(null);
  const q = useQuery({
    queryKey: ['grc', 'notifications'],
    queryFn: () =>
      get<
        {
          id: string;
          smsiId: string;
          objectId: string;
          kind: string;
          title: string;
          message: string;
          avis?: 'utile' | 'inutile' | null;
          reponse?: string | null;
          readAt: string | null;
          /** Alerte du module Vulnérabilités (ADR 0100, lot V6) ou rappel de déclaration (ADR 0105) : sans périmètre, lien
              vers la fiche de l'alerte ou de l'incident. */
          lien?: string;
        }[]
      >('/api/grc/notifications'),
  });
  // Alertes du module Vulnérabilités et rappels de déclaration d'un incident (ADR 0105) : sans périmètre du socle, listés quel
  // que soit le SMSI choisi, avec leur lien.
  const alertes = q.data?.filter((n) => !n.smsiId && n.lien) ?? [];
  const duPerimetre = q.data?.filter((n) => n.smsiId === smsi) ?? [];
  const marquerLu = async (id: string, cle: string[]) => {
    try {
      await api('PUT', `/api/grc/notifications/${id}/read`);
      await qc.invalidateQueries({ queryKey: cle });
    } catch (e) {
      setError(e);
    }
  };
  /* Rappels en lignes de tableau, comme les registres : intitulé en titre de ligne, message en texte secondaire, commandes
     compactes à droite (critique Verre, constat F98, 11/12/2026). */
  const texte = (n: { title: string; message: string; readAt: string | null }) => (
    <>
      <Text className="texte-titre">
        {n.title}
        {n.readAt && <span className="sr-only"> (lu)</span>}
      </Text>
      <Text size="sm" c="dimmed">
        {n.message}
      </Text>
    </>
  );
  return (
    <Stack>
      <ErrorAlert error={error ?? q.error} />
      {(alertes.length > 0 || duPerimetre.length > 0) && (
        <DataTable label="Mes rappels">
          <Table className="rappels-liste">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Rappel</Table.Th>
                <Table.Th>Actions</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {alertes.map((n) => (
                <Table.Tr key={n.id} data-lu={n.readAt ? 'oui' : undefined}>
                  <Table.Td>{texte(n)}</Table.Td>
                  <Table.Td>
                    <Group gap="xs" wrap="nowrap">
                      <Button size="xs" variant="light" component={Link} to={n.lien!}>
                        {n.kind === 'incident_declaration' ? 'Ouvrir l’incident' : 'Ouvrir l’alerte'}
                      </Button>
                      {!n.readAt && (
                        <Button
                          size="xs"
                          variant="subtle"
                          onClick={() => void marquerLu(n.id, ['grc', 'notifications'])}
                        >
                          Marquer comme lu
                        </Button>
                      )}
                    </Group>
                  </Table.Td>
                </Table.Tr>
              ))}
              {duPerimetre.map((n) => (
                <Table.Tr key={n.id} data-lu={n.readAt ? 'oui' : undefined}>
                  <Table.Td>
                    {texte(n)}
                    {n.kind === 'assistant_question' && (
                      <ReponseQuestion id={n.id} reponse={n.reponse ?? null} onError={setError} />
                    )}
                  </Table.Td>
                  <Table.Td>
                    <Group gap="xs">
                      <Button
                        size="xs"
                        variant="light"
                        onClick={async () => {
                          try {
                            onOpen(await get<GrcObject>(`/api/grc/${smsi}/objects/${n.objectId}`));
                          } catch (e) {
                            setError(e);
                          }
                        }}
                      >
                        Ouvrir
                      </Button>
                      {!n.readAt && (
                        <Button size="xs" variant="subtle" onClick={() => void marquerLu(n.id, ['grc'])}>
                          Marquer comme lu
                        </Button>
                      )}
                      {n.kind === 'assistant_rappel' &&
                        (n.avis ? (
                          <Text size="sm" c="dimmed">
                            Votre avis : {n.avis === 'utile' ? 'utile' : 'pas utile'}.
                          </Text>
                        ) : (
                          (['utile', 'inutile'] as const).map((avis) => (
                            <Button
                              key={avis}
                              size="xs"
                              variant="subtle"
                              onClick={async () => {
                                try {
                                  await api('PUT', `/api/grc/notifications/${n.id}/avis`, { body: { avis } });
                                  await qc.invalidateQueries({ queryKey: ['grc', 'notifications'] });
                                } catch (e) {
                                  setError(e);
                                }
                              }}
                            >
                              {avis === 'utile' ? 'Rappel utile' : 'Rappel pas utile'}
                            </Button>
                          ))
                        ))}
                    </Group>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </DataTable>
      )}
      {q.data && !alertes.length && !duPerimetre.length && <Text>Aucun rappel pour le moment.</Text>}
    </Stack>
  );
}
/** Réponse à une question de l'assistant RSSI : la personne interrogée répond ici, sans droit particulier. */
function ReponseQuestion({
  id,
  reponse,
  onError,
}: {
  id: string;
  reponse: string | null;
  onError: (e: unknown) => void;
}) {
  const qc = useQueryClient();
  const [texte, setTexte] = useState('');
  const [envoi, setEnvoi] = useState(false);
  if (reponse) return <Text size="sm">Votre réponse : {reponse}</Text>;
  return (
    <Stack gap="xs">
      <Textarea
        label="Votre réponse à l’assistant"
        description="Elle sera lue par l’assistant et par le RSSI, et envoyée au fournisseur du modèle : n’y écrivez aucune donnée personnelle."
        descriptionProps={{ 'data-aide-permanente': true }}
        value={texte}
        onChange={(e) => setTexte(e.currentTarget.value)}
        maxLength={REPONSE_QUESTION_MAX}
        autosize
        minRows={2}
      />
      <Group>
        <Button
          variant="default"
          loading={envoi}
          disabled={texte.trim() === ''}
          onClick={async () => {
            setEnvoi(true);
            try {
              await api('PUT', `/api/grc/notifications/${id}/reponse`, { body: { texte } });
              await qc.invalidateQueries({ queryKey: ['grc', 'notifications'] });
            } catch (e) {
              onError(e);
            } finally {
              setEnvoi(false);
            }
          }}
        >
          Répondre
        </Button>
      </Group>
    </Stack>
  );
}
function ExportRegister({ smsi, kind }: { smsi: string; kind: GrcKind }) {
  const [error, setError] = useState<unknown>(null);
  const download = async (html: boolean) => {
    try {
      const data = await get<unknown>(`/api/grc/${smsi}/pilotage/export?kind=${kind}`);
      const { saveBlob } = await import('../api');
      saveBlob(
        'pilotage-' + kind + (html ? '.html' : '.json'),
        html ? pilotageReport(data) : JSON.stringify(data, null, 2),
        html ? 'text/html' : 'application/json',
      );
    } catch (e) {
      setError(e);
    }
  };
  // 7.6.1 (retour du RSSI du 23/11/2026) : deux boutons discrets alignés à droite, sous le registre, au lieu de deux barres
  // pleine largeur.
  return (
    <Stack gap="xs">
      <ErrorAlert error={error} />
      <Group justify="flex-end" gap="xs" className="registre-exports">
        <Button variant="default" size="xs" onClick={() => void download(false)}>
          Exporter le registre et ses décisions
        </Button>
        <Button variant="default" size="xs" onClick={() => void download(true)}>
          Télécharger le rapport imprimable
        </Button>
      </Group>
    </Stack>
  );
}
