/* Métriques d'une tâche récurrente (ADR 0123) : le pilote choisit celles à relever quand une occurrence est déclarée
   réalisée. Une métrique est un nom et une unité ; créée ici, elle est aussitôt associée à la tâche. La cible et la formule
   se règlent dans l'indicateur. */
import { Button, Group, MultiSelect, Stack, Text, TextInput } from '@mantine/core';
import { METRIQUES_SERIE_MAX, type Metrique } from '@suivi/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '../api';
import { ErrorAlert } from '../components/common';
import { METRIQUES_KEY, nomEtUnite, useMetriques } from '../pilotage/metriques';
import { useCan } from '../session';

/** Choix proposés ; une métrique associée puis supprimée reste visible, pour pouvoir être retirée. */
export const choixMetriques = (metriques: readonly Metrique[], value: readonly string[]) => [
  ...metriques.map((m) => ({ value: m.id, label: nomEtUnite(m) })),
  ...value
    .filter((id) => !metriques.some((m) => m.id === id))
    .map((id) => ({ value: id, label: 'Métrique supprimée' })),
];

function NouvelleMetrique({ smsi, onCreee }: { smsi: string; onCreee: (m: Metrique) => void }) {
  const qc = useQueryClient();
  const [ouvert, setOuvert] = useState(false);
  const [nom, setNom] = useState('');
  const [unite, setUnite] = useState('');
  const [erreur, setErreur] = useState<unknown>(null);
  const [envoi, setEnvoi] = useState(false);
  if (!ouvert)
    return (
      <Group>
        <Button size="xs" variant="default" onClick={() => setOuvert(true)}>
          Créer une métrique
        </Button>
      </Group>
    );
  const fermer = () => {
    setOuvert(false);
    setNom('');
    setUnite('');
    setErreur(null);
  };
  const creer = async () => {
    setEnvoi(true);
    setErreur(null);
    try {
      const m = await api<Metrique>('POST', `/api/grc/${smsi}/pilotage/metriques`, { body: { nom, unite } });
      await qc.invalidateQueries({ queryKey: METRIQUES_KEY(smsi) });
      onCreee(m);
      fermer();
    } catch (e) {
      setErreur(e);
    } finally {
      setEnvoi(false);
    }
  };
  return (
    <Stack gap="xs" role="group" aria-label="Nouvelle métrique">
      <ErrorAlert error={erreur} />
      <div className="metriques-validation">
        <TextInput
          label="Nom de la métrique"
          maxLength={120}
          value={nom}
          onChange={(e) => setNom(e.currentTarget.value)}
        />
        <TextInput
          label="Unité (facultatif)"
          placeholder="ex. %, jours"
          maxLength={20}
          value={unite}
          onChange={(e) => setUnite(e.currentTarget.value)}
        />
      </div>
      <Group gap="xs">
        <Button size="xs" loading={envoi} disabled={!nom.trim()} onClick={() => void creer()}>
          Créer et associer
        </Button>
        <Button size="xs" variant="default" onClick={fermer}>
          Annuler
        </Button>
      </Group>
    </Stack>
  );
}

export function MetriquesSerie({
  smsi,
  value,
  onChange,
  readonly,
}: {
  smsi: string;
  value: string[];
  onChange: (v: string[]) => void;
  readonly: boolean;
}) {
  const can = useCan();
  const lisible = can('pilotage', 'lire');
  const q = useMetriques(smsi, lisible);
  if (!lisible)
    return value.length ? (
      <Text size="sm">
        {value.length > 1 ? `${value.length} métriques sont demandées` : 'Une métrique est demandée'} à la validation.
      </Text>
    ) : null;
  const modifiable = !readonly && !!q.data && can('pilotage', 'modifier');
  return (
    <Stack gap="xs">
      <ErrorAlert error={q.error} />
      <MultiSelect
        label="Métriques à relever à la validation"
        description="Leur valeur est demandée quand la tâche est déclarée réalisée. Les indicateurs s’en servent dans leur formule."
        descriptionProps={{ 'data-aide-permanente': true }}
        placeholder={value.length ? undefined : 'Choisir une ou plusieurs métriques'}
        searchable
        maxValues={METRIQUES_SERIE_MAX}
        data={q.data ? choixMetriques(q.data, value) : []}
        value={q.data ? value : []}
        onChange={onChange}
        disabled={!modifiable}
        nothingFoundMessage="Aucune métrique dans ce périmètre."
      />
      {modifiable && value.length < METRIQUES_SERIE_MAX && (
        <NouvelleMetrique smsi={smsi} onCreee={(m) => onChange([...value, m.id])} />
      )}
    </Stack>
  );
}
