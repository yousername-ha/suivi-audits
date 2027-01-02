/* Fenêtres de « Conformité prouvée » : créer l'action, relier une mesure, créer la tâche récurrente. Elles appellent les
   commandes existantes ; les autres réglages restent dans la fiche de chaque élément. */
import { Alert, Button, Modal, Select, Stack, TextInput } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  codeEtNom,
  jourParis,
  validDate,
  type BusinessPolicy,
  type DetailExigenceProuvee,
  type Recurrence,
} from '@suivi/shared';
import { useQuery } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { api, get } from '../api';
import { ErrorAlert } from '../components/common';
import { SelecteurPeriodicite } from '../grc/SelecteurPeriodicite';

interface Props {
  smsi: string;
  site: string;
  frameworkId: string;
  d: DetailExigenceProuvee;
  onClose: () => void;
  onFait: () => void;
}
const nomDe = (d: DetailExigenceProuvee) => {
  const { code, nom } = codeEtNom(d.id, d.title);
  return `${code} ${nom}`;
};

function Fenetre({
  titre,
  bouton,
  pret,
  message,
  envoyer,
  onClose,
  onFait,
  children,
}: {
  titre: string;
  bouton: string;
  pret: boolean;
  message: string;
  envoyer: () => Promise<void>;
  onClose: () => void;
  onFait: () => void;
  children: ReactNode;
}) {
  const [erreur, setErreur] = useState<unknown>(null);
  const [envoi, setEnvoi] = useState(false);
  const valider = async () => {
    setEnvoi(true);
    setErreur(null);
    try {
      await envoyer();
      notifications.show({ color: 'teal', message });
      onFait();
      onClose();
    } catch (e) {
      setErreur(e);
    } finally {
      setEnvoi(false);
    }
  };
  return (
    <Modal opened onClose={onClose} title={titre} closeButtonProps={{ 'aria-label': 'Fermer la fenêtre' }}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (pret && !envoi) void valider();
        }}
      >
        <Stack>
          {children}
          <ErrorAlert error={erreur} />
          <div className="preuve-fins">
            <Button variant="default" onClick={onClose}>
              Annuler
            </Button>
            <Button type="submit" variant="filled" loading={envoi} disabled={!pret}>
              {bouton}
            </Button>
          </div>
        </Stack>
      </form>
    </Modal>
  );
}

export function CreerAction({ smsi, site, frameworkId, d, onClose, onFait }: Props) {
  const [echeance, setEcheance] = useState('');
  return (
    <Fenetre
      titre="Créer l’action"
      bouton="Créer l’action"
      message="Action créée et reliée à l’exigence."
      pret={!echeance || validDate(echeance)}
      onClose={onClose}
      onFait={onFait}
      envoyer={async () => {
        const r = await api<{ creees: number }>('POST', `/api/grc/${smsi}/plan-ecarts`, {
          body: { frameworkId, requirementIds: [d.id], registreId: null, dueAt: echeance || null, confirm: 'CREER' },
        });
        if (!r.creees)
          throw new Error('Une action est déjà reliée à cette exigence, dans un plan que vous ne voyez pas.');
      }}
    >
      <p>
        « Mettre en œuvre : {nomDe(d)} », dans le plan d’actions de {site}. Le responsable se choisit ensuite dans la
        fiche.
      </p>
      <TextInput
        type="date"
        label="Échéance"
        description="Facultative."
        min={jourParis()}
        value={echeance}
        onChange={(e) => setEcheance(e.currentTarget.value)}
      />
    </Fenetre>
  );
}

type Choix = { value: string; label: string };
function ChoixMesure({
  smsi,
  deja,
  choix,
  onChoix,
  facultatif,
}: {
  smsi: string;
  deja: readonly string[];
  choix: Choix | null;
  onChoix: (c: Choix | null) => void;
  facultatif?: boolean;
}) {
  const [recherche, setRecherche] = useState('');
  const q = useQuery({
    queryKey: ['grc', smsi, 'sources', 'cibles', 'object:measure', recherche],
    queryFn: () =>
      get<{ items: { ref: string; name: string }[] }>(
        `/api/grc/${smsi}/sources?search=${encodeURIComponent(recherche)}&cibles=object:measure`,
      ),
  });
  const options = (q.data?.items ?? [])
    .filter((s) => !deja.includes(s.ref))
    .map((s) => ({ value: s.ref, label: s.name }));
  if (choix && !options.some((o) => o.value === choix.value)) options.push(choix);
  return (
    <>
      <Select
        label="Mesure"
        description={facultatif ? 'Facultative.' : undefined}
        placeholder="Chercher une mesure"
        nothingFoundMessage="Aucune mesure trouvée dans ce périmètre"
        searchable
        clearable={facultatif}
        allowDeselect={false}
        data={options}
        value={choix?.value ?? null}
        onSearchChange={(v) => setRecherche(v === choix?.label ? '' : v.slice(0, 200))}
        onChange={(_, o) => onChoix(o ?? null)}
      />
      <ErrorAlert error={q.error} />
      {!facultatif && q.data && !recherche && !options.length && (
        <Alert color="orange">Aucune mesure à relier : créez-la d’abord dans « Applicabilité et mesures ».</Alert>
      )}
    </>
  );
}

export function RelierMesure({ smsi, site, d, onClose, onFait }: Props) {
  const [choix, setChoix] = useState<Choix | null>(null);
  return (
    <Fenetre
      titre="Relier une mesure"
      bouton="Relier la mesure"
      message="Mesure reliée à l’exigence."
      pret={!!choix}
      onClose={onClose}
      onFait={onFait}
      envoyer={() =>
        api('POST', `/api/grc/${smsi}/links`, {
          body: { source: choix!.value, target: d.ref, type: 'implements', note: '' },
        })
      }
    >
      <p>
        Quelle mesure de {site} répond à « {nomDe(d)} » ?
      </p>
      <ChoixMesure smsi={smsi} deja={d.mesures.map((m) => 'object:' + m.id)} choix={choix} onChoix={setChoix} />
    </Fenetre>
  );
}

/** Traitement d'un risque, avec la mesure qui doit le réduire si elle existe déjà (ADR 0130). */
export function CreerTraitement({
  smsi,
  site,
  risque,
  onClose,
  onFait,
}: Pick<Props, 'smsi' | 'site' | 'onClose' | 'onFait'> & { risque: { id: string; nom: string } }) {
  const [nom, setNom] = useState('');
  const [effet, setEffet] = useState('');
  const [mesure, setMesure] = useState<Choix | null>(null);
  return (
    <Fenetre
      titre="Ajouter un traitement"
      bouton="Ajouter le traitement"
      message="Traitement ajouté au plan du risque."
      pret={nom.trim().length > 0}
      onClose={onClose}
      onFait={onFait}
      envoyer={() =>
        api('POST', `/api/grc/${smsi}/objects`, {
          body: {
            kind: 'treatment',
            name: nom.trim(),
            data: {
              strategy: 'reduce',
              expectedEffect: effet.trim(),
              riskRefs: ['object:' + risque.id],
              measureRefs: mesure ? [mesure.value] : [],
            },
          },
        })
      }
    >
      <p>
        Pour réduire « {risque.nom} », dans {site}. Le niveau du risque ne changera qu’à la prochaine appréciation.
      </p>
      <TextInput
        label="Que va-t-on faire ?"
        maxLength={200}
        value={nom}
        onChange={(e) => setNom(e.currentTarget.value)}
        data-autofocus
      />
      <TextInput
        label="Effet attendu"
        description="Facultatif. Par exemple : une intrusion devient moins probable."
        maxLength={500}
        value={effet}
        onChange={(e) => setEffet(e.currentTarget.value)}
      />
      <ChoixMesure smsi={smsi} deja={[]} choix={mesure} onChoix={setMesure} facultatif />
    </Fenetre>
  );
}

/** Tâche qui contrôle une exigence : elle cite ses mesures en place, sinon l'exigence elle-même. */
export function CreerTacheExigence({ d, ...props }: Props) {
  const mesures = d.mesures.filter((m) => m.enPlace && m.nature === 'mesure').map((m) => 'object:' + m.id);
  return (
    <CreerTache
      {...props}
      cible={nomDe(d)}
      refs={mesures.length ? mesures.slice(0, 100) : [d.ref]}
      message="Tâche récurrente créée. Sa première réalisation avec une pièce jointe prouvera l’exigence."
    />
  );
}

export function CreerTache({
  smsi,
  site,
  cible,
  refs,
  message,
  onClose,
  onFait,
}: Pick<Props, 'smsi' | 'site' | 'onClose' | 'onFait'> & { cible: string; refs: string[]; message: string }) {
  const [nom, setNom] = useState(`Contrôler : ${cible}`.slice(0, 200));
  const [r, setR] = useState<Recurrence>({
    active: true,
    start: jourParis(),
    time: '09:00',
    timezone: 'Europe/Paris',
    unit: 'month',
    interval: 3,
    until: null,
    count: null,
    reminderDays: 7,
  });
  const politique = useQuery({
    queryKey: ['grc', smsi, 'policy'],
    queryFn: () => get<{ definition: BusinessPolicy }>(`/api/grc/${smsi}/policy`),
  });
  const p = politique.data?.definition;
  return (
    <Fenetre
      titre="Créer la tâche récurrente"
      bouton="Créer la tâche"
      message={message}
      pret={!!p && nom.trim().length > 0 && validDate(r.start)}
      onClose={onClose}
      onFait={onFait}
      envoyer={async () => {
        await api('POST', `/api/grc/${smsi}/objects`, {
          body: {
            kind: 'task_series',
            name: nom.trim(),
            data: {
              description: '',
              ownerId: null,
              category: p!.catalogues.actionCategories[0]!.id,
              priority: 'normal',
              refs,
              recurrence: { ...r, reminderDays: p!.notifications.leadDays },
            },
          },
        });
      }}
    >
      <p>Dans {site}. Le responsable et les métriques à relever se choisissent ensuite dans la fiche.</p>
      <TextInput
        label="Nom de la tâche"
        maxLength={200}
        value={nom}
        onChange={(e) => setNom(e.currentTarget.value)}
        data-autofocus
      />
      <SelecteurPeriodicite value={r} onChange={setR} />
      <TextInput
        type="date"
        label="Première échéance"
        value={r.start}
        onChange={(e) => setR({ ...r, start: e.currentTarget.value })}
      />
      <ErrorAlert error={politique.error} />
    </Fenetre>
  );
}
