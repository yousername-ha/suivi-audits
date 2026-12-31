/* Fenêtre de création d'un incident (critique du 06/12/2026, constat F1) : « Nouvel incident » n'écrit plus rien au clic. La
   fenêtre demande l'intitulé (obligatoire), la date et l'heure de détection (préremplies à maintenant, heure de Paris) et la
   personne qui a signalé ; rien n'est enregistré avant « Enregistrer l'incident ». « Annuler », la croix et Échap ferment
   sans rien écrire. Après l'enregistrement, la fiche s'ouvre comme avant. L'API de création reste celle d'avant (intitulé,
   signalé par, périmètre) : une détection différente de l'heure du serveur est enregistrée juste après, sur l'incident créé. */
import { Button, Group, Modal, Stack, TextInput } from '@mantine/core';
import { maintenantLocalParis, type Incident } from '@suivi/shared';
import { useState } from 'react';
import { ErrorAlert } from '../components/common';
import type { Agir } from './donnees';

export interface ValeursCreation {
  title: string;
  detectedAt: string;
  reporter: string;
}
/** Valeurs de départ : intitulé vide, détection à l'heure civile de Paris (format du champ « date et heure »). */
export const valeursCreation = (maintenant = new Date()): ValeursCreation => ({
  title: '',
  detectedAt: maintenantLocalParis(maintenant),
  reporter: '',
});
export const creationValide = (v: ValeursCreation) => v.title.trim().length > 0;

/** Enregistre l'incident saisi : création (intitulé, signalé par, périmètre affiché), puis la détection si elle diffère de
    l'heure posée par le serveur. Rien n'est envoyé si la saisie est incomplète. Renvoie l'incident créé, ou undefined. */
export async function enregistrerIncident(
  agir: Agir,
  v: ValeursCreation,
  smsi?: string,
): Promise<Incident | undefined> {
  if (!creationValide(v)) return undefined;
  const reporter = v.reporter.trim();
  const i = await agir<Incident>('POST', '/api/incidents', {
    title: v.title.trim(),
    ...(reporter ? { reporter } : {}),
    ...(smsi ? { smsi } : {}),
  });
  if (!i) return undefined;
  if (v.detectedAt && v.detectedAt !== i.detectedAt)
    await agir('PATCH', `/api/incidents/${encodeURIComponent(i.id)}`, { detectedAt: v.detectedAt });
  return i;
}

/** Champs et boutons de la fenêtre (présentation). */
export function FormulaireCreationIncident({
  valeurs,
  envoi,
  erreur,
  onChange,
  onEnregistrer,
  onAnnuler,
}: {
  valeurs: ValeursCreation;
  envoi: boolean;
  erreur?: unknown;
  onChange: (v: ValeursCreation) => void;
  onEnregistrer: () => void;
  onAnnuler: () => void;
}) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (creationValide(valeurs) && !envoi) onEnregistrer();
      }}
    >
      <Stack>
        <ErrorAlert error={erreur} />
        <TextInput
          label="Intitulé"
          required
          data-autofocus
          value={valeurs.title}
          onChange={(e) => onChange({ ...valeurs, title: e.currentTarget.value })}
        />
        <TextInput
          label="Détecté le"
          type="datetime-local"
          value={valeurs.detectedAt}
          onChange={(e) => onChange({ ...valeurs, detectedAt: e.currentTarget.value })}
        />
        <TextInput
          label="Signalé par"
          value={valeurs.reporter}
          onChange={(e) => onChange({ ...valeurs, reporter: e.currentTarget.value })}
        />
        <Group justify="flex-end">
          <Button variant="default" onClick={onAnnuler}>
            Annuler
          </Button>
          <Button type="submit" loading={envoi} disabled={!creationValide(valeurs)}>
            Enregistrer l’incident
          </Button>
        </Group>
      </Stack>
    </form>
  );
}

/** Fenêtre « Nouvel incident » : l'état de la saisie vit ici, l'écriture n'a lieu qu'à « Enregistrer l'incident ». */
export function FenetreCreationIncident({
  ouverte,
  smsi,
  agir,
  erreur,
  onFermer,
  onCree,
}: {
  ouverte: boolean;
  smsi?: string;
  agir: Agir;
  erreur?: unknown;
  onFermer: () => void;
  onCree: (id: string) => void;
}) {
  return (
    <Modal
      opened={ouverte}
      onClose={onFermer}
      title="Nouvel incident"
      lockScroll={false}
      closeButtonProps={{ 'aria-label': 'Fermer sans enregistrer' }}
    >
      {ouverte && <SaisieCreation smsi={smsi} agir={agir} erreur={erreur} onFermer={onFermer} onCree={onCree} />}
    </Modal>
  );
}

function SaisieCreation({
  smsi,
  agir,
  erreur,
  onFermer,
  onCree,
}: {
  smsi?: string;
  agir: Agir;
  erreur?: unknown;
  onFermer: () => void;
  onCree: (id: string) => void;
}) {
  const [valeurs, setValeurs] = useState(() => valeursCreation());
  const [envoi, setEnvoi] = useState(false);
  const [tente, setTente] = useState(false);
  return (
    <FormulaireCreationIncident
      valeurs={valeurs}
      envoi={envoi}
      erreur={tente ? erreur : null}
      onChange={setValeurs}
      onAnnuler={onFermer}
      onEnregistrer={async () => {
        setEnvoi(true);
        setTente(true);
        try {
          const i = await enregistrerIncident(agir, valeurs, smsi);
          if (i) onCree(i.id);
        } finally {
          setEnvoi(false);
        }
      }}
    />
  );
}
