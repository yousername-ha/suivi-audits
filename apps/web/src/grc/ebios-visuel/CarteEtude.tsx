import { useQuery } from '@tanstack/react-query';
import type { ComponentProps } from 'react';
import { get } from '../../api';
import { useMethodePerimetre } from '../EchelleRisques';
import { niveauxAffiches, useRampeVerre } from '../rampe-verre';
import type { ObjetEtude } from '../Ebios';
import { CarteOperations } from './CarteOperations';
import { relierCotations, type Evaluation } from './Contours';

export function CarteEtude({
  smsi,
  etude,
  risques,
  ...props
}: ComponentProps<typeof CarteOperations> & { smsi: string; etude: string; risques: ObjetEtude[] }) {
  const { methode, chargement } = useMethodePerimetre(smsi);
  const rampe = useRampeVerre();
  const params = new URLSearchParams({ etude }).toString();
  const registre = useQuery({
    queryKey: ['grc', smsi, 'risk-register', params],
    queryFn: () => get<{ items: Evaluation[]; tronque: boolean }>(`/api/grc/${smsi}/risks/register?${params}`),
  });
  const info = registre.isError
    ? 'Registre indisponible'
    : registre.isPending || chargement
      ? 'Chargement des évaluations…'
      : registre.data.tronque
        ? 'Registre incomplet'
        : !methode
          ? 'Échelle du périmètre indisponible'
          : '';
  return (
    <>
      {info && <p role="status">{info}</p>}
      <CarteOperations
        {...props}
        cotations={relierCotations(risques, registre.data?.items ?? [])}
        echelle={niveauxAffiches(methode?.levels ?? [], rampe)}
      />
    </>
  );
}
