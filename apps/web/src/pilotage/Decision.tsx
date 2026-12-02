import { BarreFiltres } from '../components/BarreFiltres';
import {
  Alert,
  Button,
  Checkbox,
  Group,
  Modal,
  MultiSelect,
  Select,
  Stack,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import type { GrcObject, PilotageRecord } from '@suivi/shared';
import { api, errorMessage, get } from '../api';
import { ErrorAlert } from '../components/common';
import { SelecteurRegistre } from '../registres/SelecteurRegistre';
import type { Source } from './Fields';
export const OPERATION_LABELS: Record<PilotageRecord['operation'], string> = {
  proof_review: 'Examiner la preuve',
  control_execution: 'Enregistrer le contrôle',
  effectiveness: 'Vérifier l’efficacité',
  close: 'Clôturer le constat',
  reopen: 'Rouvrir le constat',
  step_validation: 'Valider les travaux de l’étape',
  approval: 'Valider la fiche',
  action_create: 'Créer une action suivie',
  risk_acceptance: 'Décider de l’acceptation du risque',
};
export function Decision({
  smsi,
  object,
  operation,
  step = '',
  onClose,
}: {
  smsi: string;
  object: GrcObject | null;
  operation: PilotageRecord['operation'];
  step?: string;
  onClose: () => void;
}) {
  const qc = useQueryClient(),
    [error, setError] = useState<unknown>(null),
    [saving, setSaving] = useState(false),
    [search, setSearch] = useState('');
  const [note, setNote] = useState(''),
    [date, setDate] = useState(''),
    [result, setResult] = useState(''),
    [refs, setRefs] = useState<string[]>([]),
    [finding, setFinding] = useState(false),
    [action, setAction] = useState(false),
    [planAccueil, setPlanAccueil] = useState<string | null>(null),
    [confirmed, setConfirmed] = useState(false),
    [until, setUntil] = useState(''),
    [liensOuverts, setLiensOuverts] = useState(false),
    [motifLiens, setMotifLiens] = useState(''),
    [requestId, setRequestId] = useState('');
  const sources = useQuery({
    queryKey: ['grc', smsi, 'sources', search],
    queryFn: () => get<{ items: Source[] }>(`/api/grc/${smsi}/sources?search=${encodeURIComponent(search)}`),
    enabled: !!object,
  });
  useEffect(() => {
    if (object) {
      setError(null);
      setNote('');
      setDate(new Date().toLocaleDateString('sv-SE'));
      setResult(
        operation === 'proof_review' || operation === 'approval' || operation === 'risk_acceptance'
          ? 'accepted'
          : operation === 'control_execution'
            ? 'pass'
            : operation === 'effectiveness'
              ? 'effective'
              : 'completed',
      );
      setRefs(
        operation === 'proof_review' && Array.isArray(object.data.documentRefs)
          ? (object.data.documentRefs as string[])
          : [],
      );
      setFinding(false);
      setAction(operation === 'action_create');
      setConfirmed(false);
      setUntil('');
      setLiensOuverts(false);
      setMotifLiens('');
      setRequestId(crypto.randomUUID());
    }
  }, [object, operation, step]);
  const acceptation = operation === 'risk_acceptance';
  const values = acceptation
    ? [
        ['accepted', 'Risque accepté'],
        ['rejected', 'Acceptation refusée'],
      ]
    : operation === 'proof_review' || operation === 'approval'
      ? [
          ['accepted', 'Accepté'],
          ['rejected', 'À corriger'],
        ]
      : operation === 'control_execution'
        ? [
            ['pass', 'Réussi'],
            ['partial', 'Partiellement réussi'],
            ['fail', 'Non réussi'],
          ]
        : operation === 'effectiveness'
          ? [
              ['effective', 'Efficace'],
              ['ineffective', 'Non efficace'],
            ]
          : [['completed', 'Travaux réalisés']];
  const options = (sources.data?.items ?? []).filter(
    (s) => operation !== 'proof_review' || s.ref.startsWith('document:'),
  );
  for (const ref of refs)
    if (!options.some((s) => s.ref === ref)) options.push({ ref, name: 'Référence sélectionnée', kind: '' });
  const save = async () => {
    if (!object) return;
    setSaving(true);
    try {
      await api('POST', `/api/grc/${smsi}/pilotage/decisions`, {
        ifMatch: object.version,
        body: {
          ref: object.id.startsWith('legacy:') ? object.id : 'object:' + object.id,
          decision: {
            operation,
            step,
            requestId,
            note,
            date,
            result,
            refs,
            createFinding: finding,
            createAction: action,
            ...(action && planAccueil ? { registreId: planAccueil } : {}),
            ...(acceptation ? { until } : {}),
            ...(operation === 'close' && liensOuverts ? { openLinksReason: motifLiens } : {}),
            confirm: 'ENREGISTRER',
          },
        },
      });
      await qc.invalidateQueries({ queryKey: ['grc', smsi] });
      onClose();
    } catch (e) {
      // Décision 7 : la clôture est refusée tant qu'un lien est ouvert ; un motif écrit permet de la prononcer quand même.
      if (operation === 'close' && errorMessage(e).startsWith('Des liens restent ouverts')) setLiensOuverts(true);
      setError(e);
    } finally {
      setSaving(false);
    }
  };
  return (
    <Modal
      opened={!!object}
      onClose={onClose}
      title={OPERATION_LABELS[operation]}
      size="lg"
      closeButtonProps={{ 'aria-label': 'Fermer la décision' }}
    >
      <Stack>
        <Text className="texte-titre">{object?.name}</Text>
        <ErrorAlert error={error ?? sources.error} />
        <TextInput
          type="date"
          label={acceptation ? 'Date de la décision' : 'Date de réalisation'}
          value={date}
          onChange={(e) => setDate(e.currentTarget.value)}
        />
        {acceptation && (
          <TextInput
            type="date"
            label="Échéance de l’acceptation"
            description="Après cette date, l’acceptation est signalée échue et doit être revue."
            value={until}
            onChange={(e) => setUntil(e.currentTarget.value)}
          />
        )}
        <Select
          allowDeselect={false}
          label="Résultat"
          data={values.map(([value, label]) => ({ value: value!, label: label! }))}
          value={result}
          onChange={(v) => {
            setResult(v ?? '');
            if (v === 'pass') setFinding(false);
          }}
        />
        <Textarea
          label={acceptation ? 'Conditions et justification de la décision' : 'Observations et justification'}
          description={
            acceptation
              ? 'Niveau de risque accepté, conditions (mesures attendues, surveillance) et raisons de la décision.'
              : 'Indiquez ce qui a été examiné ou réalisé et pourquoi vous prenez cette décision.'
          }
          value={note}
          onChange={(e) => setNote(e.currentTarget.value)}
        />
        <BarreFiltres label="Rechercher un justificatif">
          <TextInput
            label="Rechercher un justificatif"
            value={search}
            onChange={(e) => setSearch(e.currentTarget.value)}
          />
        </BarreFiltres>
        <MultiSelect
          label={
            operation === 'proof_review'
              ? 'Versions exactes des documents examinés'
              : 'Travaux réalisés et justificatifs'
          }
          searchable
          data={options.map((s) => ({ value: s.ref, label: s.name }))}
          value={refs}
          onChange={setRefs}
        />
        {operation === 'control_execution' && result !== 'pass' && (
          <Checkbox
            label="Créer un écart dans le registre existant"
            checked={finding}
            onChange={(e) => setFinding(e.currentTarget.checked)}
          />
        )}{' '}
        {['control_execution', 'effectiveness', 'approval'].includes(operation) && (
          <Checkbox
            label="Créer une action corrective suivie"
            checked={action}
            onChange={(e) => setAction(e.currentTarget.checked)}
          />
        )}
        {action && (
          <SelecteurRegistre
            smsi={smsi}
            kind="action"
            data={{}}
            object={null}
            value={planAccueil}
            onChange={setPlanAccueil}
          />
        )}
        {liensOuverts && (
          <Textarea
            label="Motif écrit de la clôture malgré les liens ouverts"
            description="Sans motif, la clôture reste refusée. Le motif est conservé avec la décision, sur la fiche et au journal d’audit ; les actions et tâches ouvertes restent suivies."
            value={motifLiens}
            onChange={(e) => setMotifLiens(e.currentTarget.value)}
            error={motifLiens.trim() && motifLiens.trim().length < 15 ? 'Au moins 15 caractères.' : undefined}
          />
        )}
        <Alert>La décision et les versions examinées sont conservées dans l’historique.</Alert>
        <Checkbox
          label="Je confirme l’enregistrement de cette décision"
          checked={confirmed}
          onChange={(e) => setConfirmed(e.currentTarget.checked)}
        />
        <Group justify="flex-end">
          <Button variant="default" onClick={onClose}>
            Annuler
          </Button>
          <Button
            loading={saving}
            disabled={
              !confirmed ||
              note.trim().length < 10 ||
              (acceptation && result === 'accepted' && !until) ||
              (liensOuverts && motifLiens.trim().length < 15)
            }
            onClick={() => void save()}
          >
            Confirmer l’enregistrement
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
