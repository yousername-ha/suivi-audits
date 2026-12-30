/* Métriques d'une tâche récurrente (ADR 0123) : indicateurs du périmètre dont la valeur sera demandée quand une occurrence est
   déclarée réalisée. Un indicateur calculé par l'application ne se saisit pas : il n'est pas proposé. */
import { MultiSelect, Text } from '@mantine/core';
import { METRIQUES_SERIE_MAX } from '@suivi/shared';
import { useQuery } from '@tanstack/react-query';
import { get } from '../api';
import { ErrorAlert } from '../components/common';
import { etatDePerimetre } from '../pilotage/perimetre-etat';
import { useCan } from '../session';

type Ligne = Record<string, unknown>;
const lignes = (v: unknown) => (Array.isArray(v) ? (v as Ligne[]) : []);
const texte = (v: unknown) => (typeof v === 'string' ? v : '');

/** Choix proposés, groupés par objectif ; une métrique déjà associée reste listée même si elle n'est plus saisissable. */
export function choixMetriques(etat: Ligne, value: readonly string[]) {
  const objectifs = new Map(lignes(etat.objectives).map((o) => [texte(o.id), texte(o.name)]));
  const groupes = new Map<string, { value: string; label: string }[]>();
  const connus = new Set<string>();
  for (const i of lignes(etat.indicators)) {
    const id = texte(i.id);
    const calcule = !!i.calc && i.auto !== false;
    if (!id || (calcule && !value.includes(id))) continue;
    connus.add(id);
    const groupe = objectifs.get(texte(i.obj)) || 'Sans objectif';
    groupes.set(groupe, [
      ...(groupes.get(groupe) ?? []),
      { value: id, label: (texte(i.name) || id) + (calcule ? ' (calculée, non demandée)' : '') },
    ]);
  }
  const absents = value.filter((id) => !connus.has(id));
  if (absents.length)
    groupes.set(
      'Indisponibles',
      absents.map((id) => ({ value: id, label: `Métrique indisponible (${id})` })),
    );
  return [...groupes].map(([group, items]) => ({ group, items }));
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
  const q = useQuery({
    queryKey: ['grc', smsi, 'legacy-objectifs'],
    queryFn: async () => etatDePerimetre(await get<Ligne>('/api/suivi/etat'), smsi),
    enabled: lisible,
  });
  if (!lisible)
    return value.length ? (
      <Text size="sm">
        {value.length > 1 ? `${value.length} métriques sont demandées` : 'Une métrique est demandée'} à la validation.
      </Text>
    ) : null;
  return (
    <>
      <ErrorAlert error={q.error} />
      <MultiSelect
        label="Métriques à renseigner à la validation"
        description="Leur valeur est demandée quand la tâche est déclarée réalisée, puis alimente les objectifs et les tableaux de bord. Les métriques se créent dans Objectifs et indicateurs."
        descriptionProps={{ 'data-aide-permanente': true }}
        placeholder={value.length ? undefined : 'Choisir une ou plusieurs métriques'}
        searchable
        maxValues={METRIQUES_SERIE_MAX}
        data={q.data ? choixMetriques(q.data, value) : []}
        value={q.data ? value : []}
        onChange={onChange}
        disabled={readonly || !q.data || !can('pilotage', 'modifier')}
        nothingFoundMessage="Aucune métrique saisissable dans ce périmètre."
      />
    </>
  );
}
