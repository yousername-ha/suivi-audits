/* Création d'un registre (ADR 0043) : famille, nom, description, périmètre de référence, autres périmètres, registre
   restreint. Formulaire commun à l'écran « Registres et droits » et aux fenêtres de registres des pages Plan d'actions et
   Tâches récurrentes (demande du RSSI du 16/12/2026 : « je crée un registre Audit interne »). Depuis une fenêtre, la famille
   est fixée et le périmètre de référence prérempli avec le périmètre affiché ; sur l'écran des registres, rien n'est
   prérempli (rendu inchangé). L'API décide seule du droit de créer. */
import { Button, Checkbox, Group, Modal, MultiSelect, Select, Stack, Textarea, TextInput } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { REGISTRE_KINDS, REGISTRE_LABELS, type RegistreDto, type RegistreKind } from '@suivi/shared';
import { api, get } from '../api';
import { ErrorAlert } from '../components/common';
import { BoutonRaison } from '../components/PiedFenetre';

interface Perimetre {
  id: string;
  name: string;
}
export const KIND_OPTIONS = REGISTRE_KINDS.map((k) => ({ value: k, label: REGISTRE_LABELS[k] }));
export const usePerimetres = () =>
  useQuery({ queryKey: ['grc', 'smsis'], queryFn: () => get<Perimetre[]>('/api/grc/smsis') });

export function NouveauRegistre({
  ouvert,
  onClose,
  onCree,
  famille,
  perimetre,
}: {
  ouvert: boolean;
  onClose: () => void;
  onCree: (r: RegistreDto) => void | Promise<void>;
  /** Famille imposée (fenêtre d'une page) : le champ est montré, non modifiable. */
  famille?: RegistreKind;
  /** Périmètre de référence proposé (périmètre affiché par la page), modifiable. */
  perimetre?: string;
}) {
  const perimetres = usePerimetres();
  const [kind, setKind] = useState<string | null>(famille ?? 'plan_actions');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [referenceId, setReferenceId] = useState<string | null>(perimetre ?? null);
  const [autres, setAutres] = useState<string[]>([]);
  const [restreint, setRestreint] = useState(false);
  const [erreur, setErreur] = useState<unknown>(null);
  const [envoi, setEnvoi] = useState(false);
  const options = (perimetres.data ?? []).map((p) => ({ value: p.id, label: p.name }));
  const valide = !!kind && !!name.trim() && !!referenceId;
  const creer = async () => {
    setEnvoi(true);
    setErreur(null);
    try {
      const r = await api<RegistreDto>('POST', '/api/registres', {
        body: { kind, name, description, referenceId, perimetres: autres, restreint },
      });
      await onCree(r);
    } catch (e) {
      setErreur(e);
    } finally {
      setEnvoi(false);
    }
  };
  return (
    <Modal opened={ouvert} onClose={onClose} title="Nouveau registre">
      <Stack>
        <ErrorAlert error={erreur} />
        <Select
          label="Famille"
          required
          allowDeselect={false}
          data={KIND_OPTIONS}
          value={kind}
          onChange={setKind}
          disabled={!!famille}
        />
        <TextInput label="Nom" required value={name} onChange={(e) => setName(e.currentTarget.value)} />
        <Textarea
          label="Description"
          autosize
          minRows={2}
          value={description}
          onChange={(e) => setDescription(e.currentTarget.value)}
        />
        <Select
          allowDeselect={false}
          label="Périmètre de référence"
          description="Politique métier et fuseau des éléments : il ne peut plus être retiré du registre."
          descriptionProps={{ 'data-aide-permanente': true }}
          required
          searchable
          data={options}
          value={referenceId}
          onChange={setReferenceId}
        />
        <MultiSelect
          label="Autres périmètres"
          description="Les éléments du registre y sont visibles sans être copiés."
          searchable
          data={options.filter((o) => o.value !== referenceId)}
          value={autres}
          onChange={setAutres}
        />
        <Checkbox
          label="Registre restreint"
          description="Seuls les droits attribués au registre (et les administrateurs) donnent accès."
          checked={restreint}
          onChange={(e) => setRestreint(e.currentTarget.checked)}
        />
        <Group justify="flex-end">
          <Button variant="default" onClick={onClose}>
            Annuler
          </Button>
          <BoutonRaison
            loading={envoi}
            raison={!valide && 'Renseignez la famille, le nom et le périmètre de référence pour créer le registre.'}
            onClick={() => void creer()}
          >
            Créer
          </BoutonRaison>
        </Group>
      </Stack>
    </Modal>
  );
}
