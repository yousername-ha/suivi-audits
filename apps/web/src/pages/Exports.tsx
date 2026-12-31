/* Exports Excel de l'outil de suivi par rubrique : Excel classique (données brutes, filtres) et Excel pro (mise en forme,
   sommaire). Les données exportées sont filtrées selon les droits de lecture de la personne.
   Dessin DocExports (validé par le RSSI le 28/11/2026, ExportsVerre.tsx) : périmètre dans l'en-tête, bandeau Classique /
   Pro (choix du mode, une seule fois) et grille de cartes. */
import { Alert, Select, Stack } from '@mantine/core';
import { Page, PageHeader } from '@suivi/ui';
import { AideDePage } from '../components/Explication';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { download, get } from '../api';
import { ErrorAlert } from '../components/common';
import { usePerimetres } from '../components/selecteurs';
import { useCan } from '../session';
import { BandeauModesExport, GrilleExportsVerre, type GroupeExport as Groupe, type ModeExport } from './ExportsVerre';

const AIDE_PERIMETRE =
  'Fiches du Pilotage exportées : contexte, risques, continuité, revues. Par défaut, le périmètre commun.';

export function ExportsPage() {
  const can = useCan();
  const autorise = can('import_export', 'exporter');
  const perimetres = usePerimetres(autorise);
  const [choisi, setPerimetre] = useState<string | null>(null);
  // Mode choisi une fois dans le bandeau (critique Verre, constat F106), classique par défaut.
  const [modeVerre, setModeVerre] = useState<ModeExport>('std');
  // Par défaut, le périmètre commun ; à défaut (compte rattaché à un autre périmètre), le premier périmètre accessible.
  const perimetre =
    choisi ??
    perimetres.data?.find((p) => p.id === '00000000-0000-4000-8000-000000000001')?.id ??
    perimetres.data?.[0]?.id ??
    null;
  const q = useQuery({
    queryKey: ['suivi', 'export', 'groupes'],
    queryFn: () => get<Groupe[]>('/api/suivi/export/groupes'),
    enabled: autorise,
  });
  if (!autorise)
    return (
      <Page>
        <Alert>Vous ne disposez pas du droit d’exporter les données.</Alert>
      </Page>
    );
  const lien = (groupe: string, mode: 'std' | 'pro') => () =>
    download(`/api/suivi/export?groupe=${groupe}&mode=${mode}${perimetre ? `&perimetre=${perimetre}` : ''}`);
  return (
    <Page>
      <PageHeader
        title="Exports Excel"
        description="Un classeur par rubrique, ou tout le SMSI en un seul fichier."
        actions={
          (perimetres.data?.length ?? 0) > 1 && (
            <Select
              className="selecteur-perimetre"
              label="Périmètre exporté"
              title={AIDE_PERIMETRE}
              data={(perimetres.data ?? []).map((p) => ({ value: p.id, label: p.name }))}
              value={perimetre}
              onChange={setPerimetre}
              allowDeselect={false}
            />
          )
        }
      />
      {(perimetres.data?.length ?? 0) > 1 && (
        <AideDePage libelle="À propos du périmètre exporté">{AIDE_PERIMETRE}</AideDePage>
      )}
      <Stack>
        <ErrorAlert error={q.error ?? perimetres.error} />
        <BandeauModesExport mode={modeVerre} onMode={setModeVerre} />
        {q.data && <GrilleExportsVerre groupes={q.data} mode={modeVerre} onExport={(g, mode) => lien(g, mode)()} />}
      </Stack>
    </Page>
  );
}
