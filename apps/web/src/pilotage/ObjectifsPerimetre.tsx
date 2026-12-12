/* Carte « Objectifs et indicateurs » de la Synthèse d'un périmètre (ISO/IEC 27001:2022, 6.2 et 9.1, BUG-055) : un seul
   modèle, celui des objectifs et indicateurs de l'outil de suivi, rattachés à un périmètre. */
import { Card, Stack, Text } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { indicateursSynthese, objectifsPilotage, pluriel } from '@suivi/shared';
import { get } from '../api';
import { useCan } from '../session';
import { etatDePerimetre } from './perimetre-etat';

/** `integre` : la liste seule (nombre d'objectifs et leurs noms), posée dans la carte « Objectifs et indicateurs » du
    tableau du Pilotage, dont l'anneau donne déjà les résultats des indicateurs : une seule carte au lieu de deux
    (critique Verre, constat F52, 11/12/2026). */
export function ObjectifsPerimetre({ smsi, integre = false }: { smsi: string; integre?: boolean }) {
  const can = useCan();
  const autorise = can('pilotage', 'lire');
  const q = useQuery({
    queryKey: ['grc', smsi, 'legacy-objectifs', 'synthese'],
    queryFn: async () => etatDePerimetre(await get<Record<string, unknown>>('/api/suivi/etat'), smsi),
    enabled: autorise,
  });
  if (!autorise || !q.data) return null;
  const objectifs = objectifsPilotage(q.data);
  const synthese = indicateursSynthese(q.data);
  if (!objectifs.length && !synthese.total) return null;
  if (integre)
    return objectifs.length ? (
      <Stack gap="2xs" className="synthese-objectifs" aria-label="Objectifs du périmètre">
        <Text size="sm" c="dimmed">
          {objectifs.length} objectif{objectifs.length > 1 ? 's' : ''} suivi{objectifs.length > 1 ? 's' : ''}
        </Text>
        {objectifs.slice(0, 5).map((o) => (
          <Text key={o.id} size="sm">
            {o.nom}
          </Text>
        ))}
        {objectifs.length > 5 && (
          <Text size="sm" c="dimmed">
            et {objectifs.length - 5} autre{objectifs.length - 5 > 1 ? 's' : ''}
          </Text>
        )}
      </Stack>
    ) : null;
  return (
    <Card withBorder aria-label="Objectifs et indicateurs du périmètre">
      <Stack gap="xs">
        <Text className="texte-titre" component="h2" size="lg">
          Objectifs et indicateurs
        </Text>
        <Text>
          {objectifs.length} objectif{objectifs.length > 1 ? 's' : ''} et {synthese.total} indicateur
          {synthese.total > 1 ? 's' : ''} saisis pour ce périmètre.
        </Text>
        {synthese.total > 0 && (
          <Text size="sm" c="dimmed">
            {pluriel(synthese.atteints, 'atteint')} · {pluriel(synthese.nonAtteints, 'non atteint', 'non atteints')} ·{' '}
            {synthese.nonMesures} sans valeur ou sans cible.
          </Text>
        )}
        {objectifs.slice(0, 5).map((o) => (
          <Text key={o.id} size="sm">
            {o.nom}
          </Text>
        ))}
      </Stack>
    </Card>
  );
}
