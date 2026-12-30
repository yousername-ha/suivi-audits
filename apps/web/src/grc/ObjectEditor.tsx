import { ListeTexte } from '../pilotage/ListeRevue';
import { AssociationsVerre } from '../pilotage/AssociationsVerre';
import { Relations } from './Relations';
import { PanneauElement, useAccesElement } from '../registres/Contribution';
import { SelecteurRegistre } from '../registres/SelecteurRegistre';
import { PlanificationSerie } from './PlanificationSerie';
import { PlanningSerie } from './PlanningSerie';
import { TachesAction } from './TachesAction';
import { MetriquesSerie } from './MetriquesSerie';
import {
  Alert,
  Autocomplete,
  Button,
  Checkbox,
  Modal,
  MultiSelect,
  NumberInput,
  Select,
  Stack,
  Tabs,
  Textarea,
  TextInput,
  Text,
} from '@mantine/core';
import { APropos } from '@suivi/ui';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import {
  GRC_LABELS,
  GRC_LIBELLES_AJOUT,
  GRC_MODULES,
  type BusinessPolicy,
  type GrcKind,
  type GrcObject,
  type Recurrence,
  type RiskData,
  type RiskMethod,
  type TacheAction,
  RISK_REF_KINDS,
  champDateHeureParis,
  instantDepuisChampParis,
  jourDuChamp,
  jourParis,
} from '@suivi/shared';
import { api, get } from '../api';
import { ErrorAlert } from '../components/common';
import { useCan } from '../session';
import { ConfigurationEditor } from './ConfigurationEditor';
import type { MethodVersion } from './Risks';
import { ChampLien } from '../pilotage/Fields';
import { SelecteurResponsable, SelecteurResponsableTypé, useResponsables } from '../components/selecteurs';
import { ConfirmationArchivage, PiedFenetre } from '../components/PiedFenetre';
const initial = (kind: GrcKind, policy: BusinessPolicy, method?: MethodVersion): Record<string, unknown> =>
  kind === 'action'
    ? {
        description: '',
        status: policy.statuses[0]!.id,
        ownerId: null,
        startAt: null,
        dueAt: null,
        priority: 'normal',
        category: policy.catalogues.actionCategories[0]!.id,
        justification: '',
        reminderDays: policy.notifications.leadDays,
        dependencies: [],
      }
    : kind === 'task_series'
      ? {
          description: '',
          ownerId: null,
          category: policy.catalogues.actionCategories[0]!.id,
          priority: 'normal',
          refs: [],
          recurrence: {
            start: jourParis(),
            time: '09:00',
            timezone: 'Europe/Paris',
            unit: 'month',
            interval: 1,
            until: null,
            count: null,
            reminderDays: policy.notifications.leadDays,
            active: true,
          },
        }
      : kind === 'risk'
        ? {
            description: '',
            code: '',
            ownerId: null,
            methodId: method?.methodId ?? '',
            methodVersion: method?.version ?? 1,
            domain: '',
            entity: '',
            scope: '',
            strategy: 'reduce',
            acceptanceReason: '',
            reviewAt: null,
            stages: {},
          }
        : {
            description: '',
            ownerId: null,
            status: 'draft',
            category:
              kind === 'measure'
                ? policy.catalogues.measureCategories[0]!.id
                : kind === 'evidence'
                  ? policy.catalogues.proofCategories[0]!.id
                  : kind === 'control'
                    ? policy.catalogues.controlTypes[0]!.id
                    : '',
            justification: '',
            refs: [],
            ...(kind === 'risk_source'
              ? { motive: '', resources: '', targetObjective: '' }
              : kind === 'feared_event'
                ? { consequences: '', severity: '', businessValue: '' }
                : kind === 'business_asset' || kind === 'process'
                  ? { mission: '', entity: '', scope: '', securityDomain: '' }
                  : kind === 'support_asset'
                    ? { assetType: '', location: '', securityDomain: '' }
                    : kind === 'strategic_scenario'
                      ? { attackPath: '', ecosystem: '', securityDomain: '' }
                      : kind === 'operational_scenario'
                        ? { attackSequence: '', likelihood: '', securityDomain: '' }
                        : kind === 'treatment'
                          ? { strategy: 'reduce', expectedEffect: '', verification: '', reviewAt: '' }
                          : kind === 'control'
                            ? { frequency: policy.catalogues.frequencies[0]!.id, result: '', performedAt: '' }
                            : kind === 'evidence'
                              ? { source: '', validUntil: '' }
                              : kind === 'indicator'
                                ? { value: 0, target: 0, unit: '', measuredAt: '' }
                                : kind === 'objective'
                                  ? { target: '', dueAt: '' }
                                  : kind === 'soa'
                                    ? { applicable: true, examinee: false, reason: '', implemented: false }
                                    : {}),
          };
export function ObjectEditor({
  smsi,
  policy,
  kind,
  object,
  opened,
  onClose,
  preset,
  onOpenObject,
}: {
  smsi: string;
  policy: BusinessPolicy;
  kind: GrcKind;
  object: GrcObject | null;
  opened: boolean;
  onClose: () => void;
  /** Création préremplie (risque issu d'une étude EBIOS RM : intitulé, étude, scénario ; action créée dans un registre
      choisi depuis la fenêtre des registres). */
  preset?: { name?: string; data?: Record<string, unknown>; registreId?: string };
  /** Ouvre une autre fiche (occurrence suivante d'une série après une validation). */
  onOpenObject?: (o: GrcObject) => void;
}) {
  const can = useCan(),
    qc = useQueryClient(),
    [name, setName] = useState(''),
    [data, setData] = useState<Record<string, unknown>>({}),
    [error, setError] = useState<unknown>(null),
    [saving, setSaving] = useState(false),
    [archiveConfirm, setArchiveConfirm] = useState(false),
    [date, setDate] = useState(jourParis()),
    [registreId, setRegistreId] = useState<string | null>(null),
    [legacyComment, setLegacyComment] = useState(''),
    [proof, setProof] = useState('');
  const owners = useResponsables(smsi);
  const methods = useQuery({
    queryKey: ['grc', smsi, 'methods'],
    queryFn: () => get<MethodVersion[]>(`/api/grc/${smsi}/methods`),
    enabled: kind === 'risk',
  });
  const scopes = useQuery({
    queryKey: ['grc', 'smsis'],
    queryFn: () =>
      get<{ id: string; name: string; riskMethodId: string | null; riskMethodVersion: number | null }[]>(
        '/api/grc/smsis',
      ),
    enabled: kind === 'risk',
  });
  const versions = useQuery({
    queryKey: ['grc', smsi, 'method-version', data.methodId],
    queryFn: () => get<MethodVersion[]>(`/api/grc/${smsi}/methods/${data.methodId}/history`),
    enabled: kind === 'risk' && typeof data.methodId === 'string' && data.methodId.length === 36,
  });
  const sources = useQuery({
    queryKey: ['grc', smsi, 'sources'],
    queryFn: () => get<{ items: { ref: string; name: string; kind: string }[] }>(`/api/grc/${smsi}/sources`),
    enabled: opened,
  });
  const history = useQuery({
    queryKey: ['grc', smsi, 'object-history', object?.id],
    queryFn: () =>
      get<{ version: number; reason: string; createdBy: string; createdAt: string; snapshot: unknown }[]>(
        `/api/grc/${smsi}/objects/${object!.id}/history`,
      ),
    enabled: !!object && !object.id.startsWith('legacy:') && opened,
  });
  useEffect(() => {
    if (opened) {
      setName(object?.name ?? preset?.name ?? '');
      setData(object?.data ?? { ...initial(kind, policy), ...(preset?.data ?? {}) });
      // Registre d'accueil : celui de la fenêtre des registres s'il est préréglé, sinon le registre par défaut.
      if (!object) setRegistreId(preset?.registreId ?? null);
      setError(null);
      setArchiveConfirm(false);
    }
  }, [opened, object, kind, policy, preset]);
  /* Méthode préremplie (critique Verre, constat F49, 11/12/2026) : celle du périmètre, sinon, une fois les méthodes
     lues, la seule méthode publiée et sa dernière version. Plusieurs méthodes publiées sans méthode de périmètre : le
     champ reste vide, à choisir (l'ordre de l'API ne désigne aucune méthode, revue de code du 11/12/2026). Un choix déjà
     fait n'est jamais remplacé. */
  useEffect(() => {
    if (opened && !object && kind === 'risk' && scopes.data) {
      const s = scopes.data.find((s) => s.id === smsi);
      const parDefaut = methods.data?.length === 1 ? methods.data[0] : undefined;
      if (s?.riskMethodId)
        setData((old) =>
          old.methodId ? old : { ...old, methodId: s.riskMethodId, methodVersion: s.riskMethodVersion ?? 1 },
        );
      else if (parDefaut)
        setData((old) =>
          old.methodId ? old : { ...old, methodId: parDefaut.methodId, methodVersion: parDefaut.version },
        );
    }
  }, [opened, object, kind, scopes.data, methods.data, smsi]);
  const set = (key: string, value: unknown) => setData((old) => ({ ...old, [key]: value }));
  const method =
    versions.data?.find((m) => m.version === data.methodVersion)?.definition ??
    methods.data?.find((m) => m.methodId === data.methodId && m.version === data.methodVersion)?.definition;
  const refs = sources.data?.items ?? [];
  const save = async () => {
    try {
      setSaving(true);
      setError(null);
      if (object?.id.startsWith('legacy:')) {
        await api('POST', '/api/grc/legacy-tasks/complete', {
          ifMatch: object.version,
          body: {
            ref: object.id,
            sourceSha: object.data.sourceSha,
            date,
            comment: legacyComment,
            proof,
            confirm: 'REALISER',
          },
        });
      } else
        await api(object ? 'PUT' : 'POST', `/api/grc/${smsi}/objects${object ? '/' + object.id : ''}`, {
          ifMatch: object?.version,
          body: { kind, name, data, ...(!object && registreId ? { registreId } : {}) },
        });
      await qc.invalidateQueries({ queryKey: ['grc', smsi] });
      onClose();
    } catch (e) {
      setError(e);
    } finally {
      setSaving(false);
    }
  };
  const acces = useAccesElement(object);
  // Un droit de gestion attribué sur l'élément ou son registre suffit à modifier, sans droit de module.
  const readonly =
    !can(object?.data.legacyRecurring ? 'pilotage' : GRC_MODULES[kind], 'modifier') && !acces?.peut.gerer;
  // Justification de clôture (F50) : demandée par le serveur pour un état terminal ; montrée alors, ou si déjà remplie.
  const etatTerminal = policy.statuses.find((st) => st.id === data.status)?.terminal === true;
  const voirJustificationCloture = etatTerminal || String(data.justification ?? '').trim() !== '';
  // Justification d'acceptation (F49) : exigée seulement pour la stratégie « accepter » ; montrée alors, ou si remplie.
  const acceptation = data.strategy === 'accept';
  const voirJustificationAcceptation = acceptation || String(data.acceptanceReason ?? '').trim() !== '';
  const domaines = [
    ...new Set([
      ...(policy.catalogues.riskDomains ?? []).map((d) => d.label),
      ...(typeof data.domain === 'string' && data.domain ? [data.domain] : []),
    ]),
  ];
  const archivable = !!object && !object.id.startsWith('legacy:') && can(GRC_MODULES[kind], 'supprimer');
  const archiver = async () => {
    if (!object) return;
    try {
      await api('DELETE', `/api/grc/${smsi}/objects/${object.id}`, { ifMatch: object.version });
      await qc.invalidateQueries({ queryKey: ['grc', smsi] });
      onClose();
    } catch (e) {
      setError(e);
    }
  };

  const risqueCompact = kind === 'risk' && !object?.id.startsWith('legacy:');
  // Tâche récurrente : mêmes onglets et même largeur que la fiche risque (demande du RSSI, 31/12/2026).
  const serie = kind === 'task_series' && !!data.recurrence;
  const compacte = risqueCompact || serie;
  const perimetre = scopes.data?.find((s) => s.id === smsi)?.name;
  const nom = (
    <TextInput
      className={risqueCompact ? 'risque-nom' : undefined}
      label={risqueCompact ? 'Risque' : 'Nom de la fiche'}
      value={name}
      onChange={(e) => setName(e.currentTarget.value)}
      disabled={readonly}
    />
  );
  const description = (
    <Textarea
      label="Description"
      value={String(data.description ?? '')}
      onChange={(e) => set('description', e.currentTarget.value)}
      autosize={risqueCompact}
      minRows={risqueCompact ? 1 : 3}
      maxRows={risqueCompact ? 4 : undefined}
      disabled={readonly}
    />
  );
  const attribution = (
    <>
      <SelecteurRegistre
        smsi={smsi}
        kind={kind}
        data={data}
        object={object}
        value={registreId}
        onChange={setRegistreId}
        disabled={readonly}
      />
      {kind === 'action' || kind === 'task_series' ? (
        <SelecteurResponsableTypé
          smsi={smsi}
          data={data}
          onChange={(patch) => setData((old) => ({ ...old, ...patch }))}
          disabled={readonly}
        />
      ) : (
        <SelecteurResponsable
          smsi={smsi}
          label={risqueCompact ? 'Propriétaire du risque' : 'Responsable'}
          sansRecherche={!risqueCompact}
          value={typeof data.ownerId === 'string' ? data.ownerId : null}
          onChange={(v) => set('ownerId', v)}
          disabled={readonly}
        />
      )}
    </>
  );
  const categorieEtPriorite = (
    <>
      <Select
        allowDeselect={false}
        label="Catégorie d’action"
        data={policy.catalogues.actionCategories.map((c) => ({ value: c.id, label: c.label }))}
        value={String(data.category ?? '')}
        onChange={(v) => set('category', v)}
        disabled={readonly}
      />
      <Select
        allowDeselect={false}
        label="Priorité"
        data={[
          { value: 'low', label: 'Faible' },
          { value: 'normal', label: 'Normale' },
          { value: 'high', label: 'Haute' },
          { value: 'urgent', label: 'Urgente' },
        ]}
        value={String(data.priority ?? 'normal')}
        onChange={(v) => set('priority', v)}
        disabled={readonly}
      />
    </>
  );
  const classement = kind === 'risk' && (
    <>
      {[
        { key: 'code', label: 'Code' },
        { key: 'entity', label: 'Entité' },
        { key: 'domain', label: risqueCompact ? 'Domaine de sécurité' : 'Domaine', exemple: 'Ex. Gestion des accès' },
        {
          key: 'scope',
          label: risqueCompact ? 'Périmètre concerné' : 'Périmètre',
          exemple: 'Ex. Applications RH du site de Lyon',
        },
      ].map(({ key, label, exemple }) =>
        key === 'scope' && risqueCompact ? (
          <Select
            key={key}
            label={label}
            searchable
            clearable
            disabled={readonly}
            placeholder={perimetre}
            value={data.scope ? String(data.scope) : null}
            data={[...new Set([...(scopes.data ?? []).map((s) => s.name), String(data.scope ?? '')].filter(Boolean))]}
            onChange={(v) => set('scope', v ?? '')}
          />
        ) : key === 'domain' ? (
          <Autocomplete
            key={key}
            className={risqueCompact ? 'risque-domain' : undefined}
            label={label}
            placeholder="Choisir dans la liste ou saisir"
            data={domaines}
            value={String(data.domain ?? '')}
            onChange={(v) => set('domain', v)}
            disabled={readonly}
            comboboxProps={{ width: 'target' }}
          />
        ) : (
          <TextInput
            key={key}
            className={risqueCompact ? 'risque-' + key : undefined}
            label={label}
            placeholder={risqueCompact ? exemple : undefined}
            value={String(data[key] ?? '')}
            onChange={(e) => set(key, e.currentTarget.value)}
            disabled={readonly}
          />
        ),
      )}
    </>
  );
  const methode = kind === 'risk' && (
    <>
      <Select
        allowDeselect={false}
        label="Méthode publiée"
        value={typeof data.methodId === 'string' ? data.methodId : null}
        data={(methods.data ?? []).map((m) => ({ value: m.methodId, label: m.definition.name }))}
        onChange={(v) => {
          const m = methods.data?.find((m) => m.methodId === v);
          setData((old) => ({ ...old, methodId: v, methodVersion: m?.version ?? 1, stages: {} }));
        }}
        disabled={readonly}
      />
      <Select
        allowDeselect={false}
        label="Version de la méthode"
        value={String(data.methodVersion ?? 1)}
        data={(versions.data ?? []).map((m) => ({ value: String(m.version), label: 'Version ' + m.version }))}
        onChange={(v) => setData((old) => ({ ...old, methodVersion: Number(v), stages: {} }))}
        disabled={readonly}
      />
      <Text size="sm">
        Un changement de méthode prépare de nouveaux ateliers. Les décisions précédentes restent conservées.
      </Text>
    </>
  );
  const traitement = kind === 'risk' && (
    <>
      <Select
        allowDeselect={false}
        label="Stratégie"
        data={(method?.strategies ?? []).map((s) => ({ value: s.kind, label: s.label }))}
        value={String(data.strategy ?? 'reduce')}
        onChange={(v) => set('strategy', v)}
        disabled={readonly}
      />
      <TextInput
        label="Date de réévaluation"
        type="date"
        value={jourDuChamp(data.reviewAt)}
        onChange={(e) => set('reviewAt', e.currentTarget.value || null)}
        disabled={readonly}
      />
      {voirJustificationAcceptation && (
        <Textarea
          label="Justification d’acceptation"
          required={acceptation}
          description={acceptation ? '10 caractères minimum' : undefined}
          value={String(data.acceptanceReason ?? '')}
          onChange={(e) => set('acceptanceReason', e.currentTarget.value)}
          disabled={readonly}
        />
      )}
    </>
  );
  const ebios = kind === 'risk' && (
    <>
      {' '}
      <ChampLien
        smsi={smsi}
        f={{ key: 'studyRef', label: 'Étude EBIOS RM', type: 'ref', cibles: RISK_REF_KINDS.risk!.studyRef }}
        value={data.studyRef ?? null}
        onChange={(v) => set('studyRef', v)}
        readonly={readonly}
      />
      <ChampLien
        smsi={smsi}
        f={{
          key: 'scenarioRef',
          label: 'Scénario opérationnel d’origine',
          type: 'ref',
          cibles: RISK_REF_KINDS.risk!.scenarioRef,
        }}
        value={data.scenarioRef ?? null}
        onChange={(v) => set('scenarioRef', v)}
        readonly={readonly}
      />
    </>
  );
  const analyse = kind === 'risk' && (
    <>
      {/* Fiche longue : l'analyse du risque forme sa propre partie (FichesSansDefilement). */}
      {!risqueCompact && (
        <Text className="texte-titre" mt="sm" data-fiche-section="Analyse">
          Identification (processus inspiré de l’ISO/IEC 27005)
        </Text>
      )}
      <ChampLien
        smsi={smsi}
        ajout={risqueCompact ? 'Associer un actif ou un processus' : undefined}
        f={{
          key: 'assetRefs',
          label: 'Actifs ou processus concernés',
          type: 'refs',
          cibles: RISK_REF_KINDS.risk!.assetRefs,
        }}
        value={data.assetRefs ?? []}
        onChange={(v) => set('assetRefs', v)}
        readonly={readonly}
      />
      {risqueCompact ? (
        <div className="risque-faits">
          <ListeTexte
            label="Menaces"
            champ="Menace"
            ajouter="Ajouter une menace"
            exemple="Ex. Panne de stockage"
            value={String(data.threat ?? '')}
            onChange={(v) => set('threat', v)}
            readonly={readonly}
            vide="Que peut-il arriver ?"
          />
          <ListeTexte
            label="Vulnérabilités"
            champ="Vulnérabilité exploitée"
            ajouter="Ajouter une vulnérabilité"
            exemple="Ex. Serveur unique"
            value={String(data.vulnerability ?? '')}
            onChange={(v) => set('vulnerability', v)}
            readonly={readonly}
            vide="Quelle faiblesse ?"
          />
          <ListeTexte
            label="Conséquences"
            champ="Conséquence"
            ajouter="Ajouter une conséquence"
            exemple="Ex. Service indisponible"
            value={String(data.consequences ?? '')}
            onChange={(v) => set('consequences', v)}
            readonly={readonly}
            vide="Quel impact ?"
          />
        </div>
      ) : (
        (
          [
            ['threat', 'Menace'],
            ['vulnerability', 'Vulnérabilité exploitée'],
            ['consequences', 'Conséquences'],
          ] as const
        ).map(([k, l]) => (
          <Textarea
            key={k}
            label={l}
            value={String(data[k] ?? '')}
            onChange={(e) => set(k, e.currentTarget.value)}
            disabled={readonly}
          />
        ))
      )}
      {risqueCompact ? (
        <details className="fiche-options">
          <summary>Liens EBIOS RM{data.studyRef || data.scenarioRef ? ' · renseignés' : ''}</summary>
          <div className="risque-grille">{ebios}</div>
        </details>
      ) : (
        <>
          <Text className="texte-titre" mt="sm">
            Filiation EBIOS RM (facultatif)
          </Text>
          {ebios}
        </>
      )}
      {method && (
        <Stages
          compact={risqueCompact}
          method={method}
          stages={data.stages as RiskData['stages']}
          onChange={(v) => set('stages', v)}
          refs={refs}
          readonly={readonly}
        />
      )}
    </>
  );
  const complements = object && (
    <Stack data-fiche-section="Liens et preuves">
      {object && acces && (
        <PanneauElement smsi={smsi} object={object} policy={policy} acces={acces} onOpenObject={onOpenObject} />
      )}
      {object && (
        <APropos label="Liens et preuves" section>
          <Relations
            smsi={smsi}
            source={object.id.startsWith('legacy:') ? object.id : 'object:' + object.id}
            sourceKind={object.id.startsWith('legacy:') ? undefined : object.kind}
          />
        </APropos>
      )}
      {history.data && history.data.length > 0 && (
        <APropos label="Historique de la fiche" section>
          {history.data.map((h) => (
            <Text key={h.version}>
              Version {h.version} · {h.createdBy} · {h.reason}
            </Text>
          ))}
        </APropos>
      )}
    </Stack>
  );
  return (
    <Modal
      opened={opened}
      classNames={
        risqueCompact
          ? { content: 'fiche-compacte fiche-defilement risque-verre' }
          : serie
            ? { content: 'fiche-compacte fiche-defilement serie-verre' }
            : undefined
      }
      onClose={onClose}
      title={object ? `Fiche — ${GRC_LABELS[kind]}` : GRC_LIBELLES_AJOUT[kind]}
      closeButtonProps={{ 'aria-label': 'Fermer la fiche de l’élément' }}
      // En Verre, les onglets du risque et de la tâche récurrente remplacent le découpage automatique.
      // Une occurrence de tâche récurrente s'ouvre dans une fenêtre centrale compacte (validation OK, KO, NA) ; les autres
      // fiches, plus longues, gardent la grande fenêtre.
      {...(compacte
        ? ({ size: 'md', centered: true } as const)
        : object && typeof object.data.seriesId === 'string' && object.data.seriesId
          ? ({ size: 'lg', centered: true } as const)
          : ({ size: 'xl' } as const))}
    >
      <Stack className={compacte ? 'fiche-saisie' : 'fenetre-formulaire grille-reguliere'}>
        <ErrorAlert error={error ?? owners.error ?? history.error} />
        {risqueCompact ? (
          <Tabs key={object?.id ?? 'creation'} defaultValue="fiche" keepMounted>
            <Tabs.List aria-label="Rubriques du risque">
              <Tabs.Tab value="fiche">Informations</Tabs.Tab>
              <Tabs.Tab value="analyse">Analyse</Tabs.Tab>
              <Tabs.Tab value="traitement">Traitement</Tabs.Tab>
              {object && <Tabs.Tab value="liens">Liens et preuves</Tabs.Tab>}
            </Tabs.List>
            <Tabs.Panel value="fiche">
              <div className="risque-grille">
                {nom}
                {attribution}
                {description}
                <details className="fiche-options">
                  <summary>Code, entité, domaine et périmètre{data.code ? ' · ' + String(data.code) : ''}</summary>
                  <div className="risque-grille">{classement}</div>
                </details>
              </div>
            </Tabs.Panel>
            <Tabs.Panel value="analyse">
              <div className="risque-grille">
                {method ? (
                  <details className="fiche-options">
                    <summary>
                      Méthode · {method.name} (v{String(data.methodVersion)})
                    </summary>
                    <div className="risque-grille">{methode}</div>
                  </details>
                ) : (
                  methode
                )}
                {analyse}
              </div>
            </Tabs.Panel>
            <Tabs.Panel value="traitement">
              <div className="risque-grille">{traitement}</div>
            </Tabs.Panel>
            {object && <Tabs.Panel value="liens">{complements}</Tabs.Panel>}
          </Tabs>
        ) : serie ? (
          <Tabs key={object?.id ?? 'creation'} defaultValue="tache" keepMounted>
            <Tabs.List aria-label="Rubriques de la tâche récurrente">
              <Tabs.Tab value="tache">Tâche</Tabs.Tab>
              <Tabs.Tab value="planification">Planification</Tabs.Tab>
              <Tabs.Tab value="jours">Jours exclus</Tabs.Tab>
              <Tabs.Tab value="liens">{object ? 'Liens et historique' : 'Liens'}</Tabs.Tab>
            </Tabs.List>
            <Tabs.Panel value="tache">
              <div className="risque-grille">
                <div>{nom}</div>
                {description}
                {attribution}
                {categorieEtPriorite}
                <div>
                  <MetriquesSerie
                    smsi={smsi}
                    value={Array.isArray(data.indicateurs) ? (data.indicateurs as string[]) : []}
                    onChange={(v) => set('indicateurs', v)}
                    readonly={readonly}
                  />
                </div>
              </div>
            </Tabs.Panel>
            <Tabs.Panel value="planification">
              <PlanificationSerie
                value={data.recurrence as Recurrence}
                onChange={(r) => set('recurrence', r)}
                readonly={readonly}
              />
            </Tabs.Panel>
            <Tabs.Panel value="jours">
              <PlanningSerie
                smsi={smsi}
                serieId={object?.id ?? null}
                version={object?.version ?? null}
                recurrence={data.recurrence as Recurrence}
                onChange={(r) => set('recurrence', r)}
                onImporte={() => {
                  void qc.invalidateQueries({ queryKey: ['grc', smsi] });
                  onClose();
                }}
                readonly={readonly}
              />
            </Tabs.Panel>
            <Tabs.Panel value="liens">
              <Stack>
                <MultiSelect
                  label="Objets SMSI liés à chaque occurrence"
                  searchable
                  value={Array.isArray(data.refs) ? (data.refs as string[]) : []}
                  data={refs.map((r) => ({ value: r.ref, label: r.name + ' · ' + r.kind }))}
                  onChange={(v) => set('refs', v)}
                  disabled={readonly}
                />
                {complements}
              </Stack>
            </Tabs.Panel>
          </Tabs>
        ) : object?.id.startsWith('legacy:') ? (
          <>
            <Alert>
              Source historique conservée. La réalisation est enregistrée directement dans cette source, sans copie
              d’action.
            </Alert>
            <Text className="texte-titre">{object.name}</Text>
            <Text>Responsable : {String(object.data.ownerLabel || 'Non attribué')}</Text>
            <TextInput
              type="date"
              label="Date de réalisation"
              value={date}
              onChange={(e) => setDate(e.currentTarget.value)}
            />
            <Textarea
              label="Commentaire et justification"
              value={legacyComment}
              onChange={(e) => setLegacyComment(e.currentTarget.value)}
            />
            <Textarea label="Justificatif historique" value={proof} onChange={(e) => setProof(e.currentTarget.value)} />
          </>
        ) : (
          <>
            {nom}
            {description}
            {attribution}
            {kind === 'action' && categorieEtPriorite}
            {kind === 'action' && (
              <>
                <Select
                  label="Modèle d’action"
                  clearable
                  data={policy.templates.map((t) => ({ value: t.id, label: t.label }))}
                  onChange={(v) => {
                    const t = policy.templates.find((t) => t.id === v);
                    if (t) setData((old) => ({ ...old, description: t.text, category: t.category }));
                  }}
                />
                <Select
                  allowDeselect={false}
                  label="État de l’action"
                  data={policy.statuses.map((s) => ({ value: s.id, label: s.label }))}
                  value={String(data.status ?? '')}
                  onChange={(v) => set('status', v)}
                  disabled={readonly}
                />
                {(['startAt', 'dueAt'] as const).map((k) => (
                  <TextInput
                    key={k}
                    type="datetime-local"
                    label={k === 'startAt' ? 'Début' : 'Échéance'}
                    // Précision portée par chaque date (F50). Saisie et affichage à l'heure de Paris, enregistrement en UTC
                    // (critique Verre, constat F7 : la saisie n'est plus lue comme une heure UTC).
                    description="Date et heure de Paris."
                    value={champDateHeureParis(data[k] ? String(data[k]) : null)}
                    onChange={(e) => set(k, instantDepuisChampParis(e.currentTarget.value))}
                    disabled={readonly}
                  />
                ))}
                <NumberInput
                  label="Rappel avant l’échéance (jours)"
                  min={0}
                  max={365}
                  value={Number(data.reminderDays ?? 7)}
                  onChange={(v) => set('reminderDays', Number(v))}
                  disabled={readonly}
                />
                {voirJustificationCloture && (
                  <Textarea
                    label="Justification de clôture"
                    description="Obligatoire pour clore l’action : 10 caractères au moins."
                    descriptionProps={{ 'data-aide-permanente': true }}
                    required={etatTerminal}
                    value={String(data.justification ?? '')}
                    onChange={(e) => set('justification', e.currentTarget.value)}
                    disabled={readonly}
                  />
                )}
                <MultiSelect
                  label="Dépendances (actions)"
                  value={Array.isArray(data.dependencies) ? (data.dependencies as string[]) : []}
                  data={refs
                    .filter(
                      (r) => r.kind === 'action' && r.ref.startsWith('object:') && r.ref !== 'object:' + object?.id,
                    )
                    .map((r) => ({ value: r.ref.slice(7), label: r.name }))}
                  onChange={(v) => set('dependencies', v)}
                  disabled={readonly}
                />
                {/* Tâches de l'action (ADR 0111) : enregistrées avec la fiche ; pas pour une occurrence de série. */}
                {!data.seriesId && (
                  <TachesAction
                    smsi={smsi}
                    taches={Array.isArray(data.taches) ? (data.taches as TacheAction[]) : []}
                    onChange={(t) => set('taches', t)}
                    readonly={readonly}
                  />
                )}
              </>
            )}
            {methode}
            {classement}
            {traitement}
            {analyse}
            {!['action', 'task_series', 'risk'].includes(kind) && (
              <fieldset disabled={readonly} className="grc-fieldset">
                <MultiSelect
                  label="Objets liés dans le référentiel SMSI"
                  searchable
                  data={refs.map((r) => ({ value: r.ref, label: r.name }))}
                  value={Array.isArray(data.refs) ? (data.refs as string[]) : []}
                  onChange={(v) => set('refs', v)}
                />
                <ConfigurationEditor
                  value={Object.fromEntries(
                    Object.entries(data).filter(([k]) => !['ownerId', 'description', 'refs'].includes(k)),
                  )}
                  onChange={(v) => setData((old) => ({ ...old, ...(v as Record<string, unknown>) }))}
                />
              </fieldset>
            )}
          </>
        )}
        {!compacte && complements}
        <PiedFenetre
          onAnnuler={onClose}
          annuler={readonly ? 'Fermer' : 'Annuler'}
          avecEnregistrer={!readonly}
          onEnregistrer={() => void save()}
          enregistrer={object?.id.startsWith('legacy:') ? 'Confirmer la réalisation dans la source' : 'Enregistrer'}
          enCours={saving}
          gauche={
            archivable &&
            (archiveConfirm ? (
              <ConfirmationArchivage onConfirmer={() => void archiver()} onRenoncer={() => setArchiveConfirm(false)} />
            ) : (
              <Button variant="subtle" onClick={() => setArchiveConfirm(true)}>
                Archiver la fiche
              </Button>
            ))
          }
        />
      </Stack>
    </Modal>
  );
}
function Stages({
  compact,
  method,
  stages,
  onChange,
  refs,
  readonly,
}: {
  compact: boolean;
  method: RiskMethod;
  stages: RiskData['stages'];
  onChange: (s: RiskData['stages']) => void;
  refs: { ref: string; name: string }[];
  readonly: boolean;
}) {
  return (
    <Stack>
      {method.stages.map((step) => {
        const current = stages[step.id] ?? { status: 'draft' as const, values: {}, comment: '' };
        const update = (key: string, value: unknown) =>
          onChange({ ...stages, [step.id]: { ...current, values: { ...current.values, [key]: value as string } } });
        const contenu = (
          <Stack key={step.id}>
            {!compact && <Text className="texte-titre">{step.label}</Text>}
            <Text size="sm">{step.description}</Text>
            {method.fields
              .filter((f) => f.stage === step.id)
              .map((f) => {
                const v = current.values[f.id];
                return f.type === 'choice' ? (
                  <Select
                    allowDeselect={false}
                    key={f.id}
                    label={f.label}
                    required={f.required}
                    data={f.options.map((o) => ({ value: o.id, label: o.label }))}
                    value={typeof v === 'string' ? v : null}
                    onChange={(value) => update(f.id, value ?? '')}
                    disabled={readonly}
                  />
                ) : f.type === 'number' ? (
                  <NumberInput
                    key={f.id}
                    label={f.label}
                    value={typeof v === 'number' ? v : ''}
                    onChange={(value) => update(f.id, Number(value))}
                    disabled={readonly}
                  />
                ) : f.type === 'boolean' ? (
                  <Checkbox
                    key={f.id}
                    label={f.label}
                    checked={v === true}
                    onChange={(e) => update(f.id, e.currentTarget.checked)}
                    disabled={readonly}
                  />
                ) : f.type === 'references' && compact ? (
                  <AssociationsVerre
                    key={f.id}
                    label={f.label}
                    ajouter={'Associer une référence pour ' + f.label}
                    value={Array.isArray(v) ? v : []}
                    options={refs.map((r) => ({ value: r.ref, label: r.name }))}
                    onChange={(values) => update(f.id, values)}
                    readonly={readonly}
                  />
                ) : f.type === 'references' ? (
                  <MultiSelect
                    key={f.id}
                    label={f.label}
                    searchable
                    value={Array.isArray(v) ? v : []}
                    data={refs.map((r) => ({ value: r.ref, label: r.name }))}
                    onChange={(values) => update(f.id, values)}
                    disabled={readonly}
                  />
                ) : f.type === 'longtext' ? (
                  <Textarea
                    key={f.id}
                    label={f.label}
                    required={f.required}
                    value={String(v ?? '')}
                    onChange={(e) => update(f.id, e.currentTarget.value)}
                    disabled={readonly}
                  />
                ) : (
                  <TextInput
                    key={f.id}
                    type={f.type === 'date' ? 'date' : 'text'}
                    label={f.label}
                    value={String(v ?? '')}
                    onChange={(e) => update(f.id, e.currentTarget.value)}
                    disabled={readonly}
                  />
                );
              })}
            <Textarea
              label={'Commentaire — ' + step.label}
              value={current.comment}
              onChange={(e) => onChange({ ...stages, [step.id]: { ...current, comment: e.currentTarget.value } })}
              disabled={readonly}
            />
            <Select
              allowDeselect={false}
              label={'Validation — ' + step.label}
              value={current.status}
              data={[
                { value: 'draft', label: 'Brouillon' },
                { value: 'reviewed', label: 'Revue' },
                { value: 'validated', label: 'Validée' },
              ]}
              onChange={(v) => onChange({ ...stages, [step.id]: { ...current, status: v as typeof current.status } })}
              disabled={readonly}
            />
          </Stack>
        );
        if (!compact) return contenu;
        return (
          <details key={step.id} className="risque-etape">
            <summary>
              {step.label}
              <small>{{ draft: 'Brouillon', reviewed: 'Revue', validated: 'Validée' }[current.status]}</small>
            </summary>
            {contenu}
          </details>
        );
      })}
    </Stack>
  );
}
