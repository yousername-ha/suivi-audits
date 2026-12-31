import { QueryClient } from '@tanstack/react-query';
import { expect, it } from 'vitest';
import { actualiserObjectifsEtProcessus, CARTES_PROCESSUS_KEY } from '../src/processus/actualisation';

it('actualise les objectifs et les cartes du seul périmètre modifié, même avant expiration du cache', async () => {
  const qc = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000 } } });
  const cles = (smsi: string) => [
    CARTES_PROCESSUS_KEY(smsi),
    ['grc', smsi, 'legacy-objectifs'],
    ['grc', smsi, 'legacy-objectifs', 'boites'],
    ['grc', smsi, 'legacy-objectifs', 'synthese'],
    ['grc', smsi, 'business-register', 'objective', ''],
  ];
  for (const cle of [...cles('A'), ...cles('B')]) qc.setQueryData(cle, []);
  await actualiserObjectifsEtProcessus(qc, 'A');
  for (const cle of cles('A')) expect(qc.getQueryState(cle)?.isInvalidated).toBe(true);
  for (const cle of cles('B')) expect(qc.getQueryState(cle)?.isInvalidated).toBe(false);
  qc.clear();
});
