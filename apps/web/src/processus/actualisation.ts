import type { QueryClient } from '@tanstack/react-query';

export const CARTES_PROCESSUS_KEY = (smsi: string) => ['grc', smsi, 'processus-cartes'] as const;

/** Les fiches de Pilotage et les cartes utilisent les mêmes objectifs et rattachements. */
export function actualiserObjectifsEtProcessus(qc: QueryClient, smsi: string) {
  return Promise.all([
    qc.invalidateQueries({ queryKey: CARTES_PROCESSUS_KEY(smsi) }),
    qc.invalidateQueries({ queryKey: ['grc', smsi, 'legacy-objectifs'] }),
    qc.invalidateQueries({ queryKey: ['grc', smsi, 'business-register'] }),
    qc.invalidateQueries({ queryKey: ['synthese'] }),
  ]);
}
