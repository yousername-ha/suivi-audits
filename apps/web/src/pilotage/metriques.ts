/* Métriques du périmètre (ADR 0123) : lecture partagée par la tâche récurrente, qui les relève, et par l'indicateur, dont la
   formule les utilise. La clé commence par ['grc', smsi] : elle suit les validations et les écritures du périmètre. */
import type { MetriqueDto } from '@suivi/shared';
import { useQuery } from '@tanstack/react-query';
import { get } from '../api';

export const METRIQUES_KEY = (smsi: string) => ['grc', smsi, 'metriques'] as const;
export const useMetriques = (smsi: string, enabled = true) =>
  useQuery({
    queryKey: METRIQUES_KEY(smsi),
    queryFn: async () => (await get<{ items: MetriqueDto[] }>(`/api/grc/${smsi}/pilotage/metriques`)).items,
    enabled,
  });
/** « Taux de réussite (%) ». */
export const nomEtUnite = (m: { nom: string; unite: string }) => (m.unite ? `${m.nom} (${m.unite})` : m.nom);
