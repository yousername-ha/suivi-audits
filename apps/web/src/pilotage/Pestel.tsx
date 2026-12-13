/* PESTEL des enjeux externes (ISO 9001:2015, 4.1) : regroupement des enjeux existants de la carte de contexte, jamais un
   nouvel objet. La norme ne cite pas le PESTEL : l'écran le dit, et rappelle que « politique » et « environnemental »
   vont au-delà de la note 2 de 4.1. Les enjeux internes (note 3) restent hors PESTEL.
   Registre des enjeux (ADR 0116, décisions du RSSI du 29/11/2026) : sens de chaque enjeu (PUT …/pestel/sens) et risques et
   pistes de progrès qui en découlent (PUT …/pestel/fiches, ajouts et retraits), mêmes droits que le classement. */
import { Button, Group, Loader, Stack, Text } from '@mantine/core';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
  jourParis,
  syntheseParties,
  type EnjeuPestel,
  type ProcessusCartes,
  type SensEnjeu,
  type VuePestel,
} from '@suivi/shared';
import { api, get } from '../api';
import { ErrorAlert } from '../components/common';
import { CARTES_PROCESSUS_KEY } from '../processus/CartesProcessus';
import { useCan } from '../session';
import { PestelStudio } from './PestelStudio';

const SOCLE = '00000000-0000-4000-8000-000000000001';

/** Présentation « constellation Studio » (refonte Neon, lot 5) : lecture et PUT existants inchangés ; les contrôles sont
    indisponibles pendant l'enregistrement, puis les valeurs reviennent de l'API. Une erreur reste affichée sans rien
    modifier. Les noms des processus viennent des cartes des processus du périmètre ; un code non résolu reste affiché. */
export function Pestel({ smsi }: { smsi: string }) {
  const can = useCan(),
    qc = useQueryClient(),
    modifiable = can('pilotage', 'modifier'),
    [erreur, setErreur] = useState<unknown>(null),
    [enCours, setEnCours] = useState(false);
  const q = useQuery({
    queryKey: ['grc', smsi, 'pestel'],
    queryFn: () => get<VuePestel>(`/api/grc/${smsi}/pilotage/pestel`),
  });
  const processus = useQuery({
    queryKey: CARTES_PROCESSUS_KEY(smsi),
    queryFn: () => get<ProcessusCartes>(`/api/grc/${smsi}/pilotage/processus-cartes`),
  });
  /** Une écriture du registre des enjeux : contrôles indisponibles pendant l'envoi, puis valeurs relues de l'API. */
  const ecrire = async (chemin: string, body: unknown) => {
    if (!modifiable || enCours) return false;
    setEnCours(true);
    try {
      setErreur(null);
      await api('PUT', `/api/grc/${smsi}/pilotage/pestel${chemin}`, { body });
      await qc.invalidateQueries({ queryKey: ['grc', smsi, 'pestel'] });
      // Le sens d'un enjeu change le SWOT des processus.
      if (chemin === '/sens') {
        await qc.invalidateQueries({ queryKey: ['grc', smsi, 'swot-fiches'] });
        await qc.invalidateQueries({ queryKey: ['grc', smsi, 'swot-synthese'] });
      }
      return true;
    } catch (x) {
      setErreur(x);
      return false;
    } finally {
      setEnCours(false);
    }
  };
  const classer = (e: EnjeuPestel, facteur: string | null) => ecrire('', { assignments: { [e.ref]: facteur ?? '' } });
  const orienter = (e: EnjeuPestel, sens: SensEnjeu | null) => ecrire('/sens', { sens: { [e.ref]: sens ?? '' } });
  const relier = (e: EnjeuPestel, ajouter: string[], retirer: string[]) =>
    ecrire('/fiches', { enjeu: e.ref, ajouter, retirer });
  const vue = q.data;
  return (
    <Stack>
      <ErrorAlert error={erreur ?? q.error} />
      {q.isPending && (
        <Group justify="center" py="xl">
          <Loader aria-label="Chargement du PESTEL" />
        </Group>
      )}
      {!vue && q.isError && (
        <Group>
          <Button variant="default" loading={q.isFetching} onClick={() => void q.refetch()}>
            Réessayer
          </Button>
        </Group>
      )}
      {vue && (
        <PestelStudio
          key={smsi}
          smsi={smsi}
          vue={vue}
          processus={new Map((processus.data?.processus ?? []).map((p) => [p.id, p.name]))}
          modifiable={modifiable}
          enCours={enCours}
          onClasser={classer}
          onOrienter={orienter}
          onRelier={relier}
        />
      )}
    </Stack>
  );
}

/** Chiffres clés des parties intéressées (ISO 9001:2015, 4.2), lus dans le registre de l'outil de suivi. */
export function SynthesePartiesBandeau({ smsi }: { smsi: string }) {
  const q = useQuery({
    queryKey: ['grc', smsi, 'legacy-parties'],
    queryFn: () => get<{ interested?: { addressed?: unknown; reviewed?: unknown }[] }>('/api/suivi/etat'),
    enabled: smsi === SOCLE,
  });
  if (smsi !== SOCLE || !q.data) return null;
  const s = syntheseParties(q.data.interested ?? [], jourParis());
  return (
    <Group gap="lg" aria-label="Synthèse des parties intéressées">
      {[
        [s.total, 'parties intéressées'],
        [s.traitees, 'exigences traitées'],
        [s.partielles, 'partiellement ou non traitées'],
        [s.nonRevues, 'non revues depuis un an'],
      ].map(([n, l]) => (
        <div key={String(l)} className="carte-chiffre">
          <Text size="sm" className="carte-chiffre__libelle">
            {l}
          </Text>
          <Text className="texte-appuye carte-chiffre__valeur" size="xl">
            {n}
          </Text>
        </div>
      ))}
    </Group>
  );
}
