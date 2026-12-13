/* Validation de l'ouverture d'un flux vers l'extérieur (ADR 0097, précision du RSSI du 15/11/2026) : activer un module ouvre
   son flux, sans étape séparée. Le geste d'activation du module (interrupteur de l'assistant, envoi des courriels, mode ACME,
   analyse antivirus, mises à jour depuis l'interface) affiche une fois cette fenêtre : destinations, ports, données qui
   sortent, porteur, pare-feu à faire autoriser, case de validation obligatoire. Réutilisée par l'assistant d'installation
   (« Activer / Plus tard », lot 3). */
import { Alert, Button, Checkbox, Group, List, Modal, Stack, Text, Title } from '@mantine/core';
import {
  fluxExterne,
  fluxSelonMandataire,
  passeParMandataire,
  PRECISION_MANDATAIRE,
  type FluxExterneDefinition,
  type FluxModule,
} from '@suivi/shared';
import { useCallback, useState, type ReactNode } from 'react';
import { peutConfirmer } from '../flux-externes';

/** Destinations d'un module : hôte puis ports, chacun sur sa ligne si la place manque ; les noms d'hôte longs se coupent
    plutôt que de déborder (classe « flux-texte », packages/ui). */
export function Destinations({
  f,
  portsEnInfobulle = false,
}: {
  f: FluxExterneDefinition;
  portsEnInfobulle?: boolean;
}) {
  return (
    <List size="sm" spacing="xs" className="flux-texte flux-destinations">
      {f.destinations.map((d) => {
        // Critique Verre, constat F35 (11/12/2026) : hors des fenêtres de validation (où le port sert à régler le
        // pare-feu), « TCP 443 (HTTPS) » se lit « HTTPS », le port restant en info-bulle.
        const lisible = portsEnInfobulle ? /^TCP \d+ \(([^)]+)\)$/.exec(d.ports)?.[1] : undefined;
        return (
          <List.Item key={`${d.sens}-${d.hote}`}>
            {`${d.sens === 'entrant' ? 'Entrant depuis' : 'Sortant vers'} ${d.hote} `}
            <span className="flux-ports" title={lisible ? d.ports : undefined}>{`· ${lisible ?? d.ports}`}</span>
          </List.Item>
        );
      })}
    </List>
  );
}

/** Contenu de la validation, sans fenêtre : l'assistant d'installation peut l'afficher dans sa propre étape. */
export function DetailValidationFlux({
  module,
  valide,
  onValide,
  precision,
  mandataire = false,
}: {
  module: FluxModule;
  valide: boolean;
  onValide: (v: boolean) => void;
  /** Précision propre à l'instance qui ouvre le flux (port réglé de Tenable…), affichée sous les destinations. */
  precision?: string;
  /** Mandataire sortant de l'établissement actif (ADR 0101) : un flux qui l'utilise le dit, et sa ligne de pare-feu devient
      la sortie vers le mandataire. */
  mandataire?: boolean;
}) {
  const f = fluxSelonMandataire(fluxExterne(module), mandataire);
  return (
    <Stack className="flux-texte">
      <Text size="sm">
        Activer ce module ouvre un flux vers l’extérieur du serveur. {f.role} La décision est inscrite au journal
        d’audit ; désactiver le module referme le flux.
      </Text>
      <Stack gap="xs">
        <Title order={3} size="h6">
          Destinations et ports
        </Title>
        <Destinations f={f} />
        {precision && (
          <Text className="texte-fort" size="sm">
            {precision}
          </Text>
        )}
        {passeParMandataire(module, mandataire) && (
          <Text className="texte-fort" size="sm">
            {PRECISION_MANDATAIRE}
          </Text>
        )}
      </Stack>
      <Stack gap="xs">
        <Title order={3} size="h6">
          Ce qui sort du serveur
        </Title>
        <Text size="sm">{f.donnees}</Text>
      </Stack>
      <Stack gap="xs">
        <Title order={3} size="h6">
          Qui émet le flux
        </Title>
        <Text size="sm">{f.porteur.libelle}.</Text>
      </Stack>
      <Alert color="blue" title="Pare-feu de l’hôte et du réseau">
        La plateforme ouvre son propre flux ; le pare-feu reste du ressort de l’équipe infrastructure. À faire autoriser
        :
        <List size="sm" mt="xs">
          {f.pareFeu.map((r) => (
            <List.Item key={r}>{r}</List.Item>
          ))}
        </List>
      </Alert>
      <Text size="sm">
        L’exécutant d’exploitation applique la décision à son prochain passage (moins d’une minute).
      </Text>
      <Checkbox
        label="J’ai pris connaissance des destinations, des ports et des données qui sortent, et j’autorise ce flux."
        checked={valide}
        onChange={(e) => onValide(e.currentTarget.checked)}
      />
    </Stack>
  );
}

/** Fenêtre de validation : « Confirmer » n'est possible qu'une fois la case cochée. */
export function ValidationFlux({
  module,
  onConfirm,
  onCancel,
  precision,
  mandataire,
}: {
  module: FluxModule;
  onConfirm: () => void;
  onCancel: () => void;
  precision?: string;
  mandataire?: boolean;
}) {
  const [valide, setValide] = useState(false);
  const f = fluxExterne(module);
  return (
    <Modal
      opened
      onClose={onCancel}
      title={`Activer « ${f.libelle} » : ouvrir son flux`}
      centered
      lockScroll={false}
      size="lg"
      classNames={{ content: 'fenetre-flux' }}
    >
      <Stack>
        <DetailValidationFlux
          module={module}
          valide={valide}
          onValide={setValide}
          precision={precision}
          mandataire={mandataire}
        />
        <Group justify="flex-end" className="fenetre-flux__actions">
          <Button variant="default" onClick={onCancel}>
            Annuler
          </Button>
          <Button disabled={!peutConfirmer(true, valide, false)} onClick={onConfirm}>
            Confirmer
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}

/** Geste d'activation : `valider(module)` affiche la fenêtre et rend vrai si l'administrateur a coché et confirmé. Rendre
    `fenetre` dans la page. `mandataire` : le mandataire sortant de l'établissement est actif (ADR 0101). */
export function useValidationFlux(): {
  valider: (m: FluxModule, precision?: string, mandataire?: boolean) => Promise<boolean>;
  fenetre: ReactNode;
} {
  const [demande, setDemande] = useState<{
    module: FluxModule;
    precision?: string;
    mandataire?: boolean;
    repondre: (ok: boolean) => void;
  } | null>(null);
  const valider = useCallback(
    (module: FluxModule, precision?: string, mandataire?: boolean) =>
      new Promise<boolean>((repondre) => setDemande({ module, precision, mandataire, repondre })),
    [],
  );
  const fin = (ok: boolean) => {
    demande?.repondre(ok);
    setDemande(null);
  };
  return {
    valider,
    fenetre: demande ? (
      <ValidationFlux
        key={demande.module}
        module={demande.module}
        precision={demande.precision}
        mandataire={demande.mandataire}
        onConfirm={() => fin(true)}
        onCancel={() => fin(false)}
      />
    ) : null,
  };
}
