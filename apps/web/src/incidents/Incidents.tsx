import { BarreFiltres } from '../components/BarreFiltres';
import { Surligne } from '../components/BarreOutils';
import { compterPuces, correspond } from '../components/recherche-liste';
/* Registre des incidents (reprise des pages « Incidents » de l'outil de suivi) et fiche d'un incident à onglets
   (ADR 0091) : « Fiche », « Qualification guidée » (questionnaire oui / non / je ne sais pas, qualification proposée,
   obligations) et « Chronologie et RETEX ». Priorité ITIL impact × urgence, action du registre des écarts. Bloc
   « Déclarations » de l'onglet Fiche : déclarations réglementaires santé et NIS 2 (ADR 0105).
   Données lues et écrites dans l'état historique (clé `incidents`), sous verrou. Critique du 06/12/2026 : création par une
   fenêtre (F1), résumé en lecture et échéances réglementaires en tête de fiche (F39, F3), priorité P1 et P2 marquée (F8),
   suppression rangée dans « Autres actions » (F9). */
import {
  Anchor,
  Button,
  Checkbox,
  Group,
  Menu,
  TextInput,
  SegmentedControl,
  Stack,
  Table,
  Tabs,
  Text,
  Title,
} from '@mantine/core';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import {
  CATEGORIES_INCIDENT,
  NIVEAUX_INCIDENT,
  QUALIFICATIONS_INCIDENT,
  STATUTS_INCIDENT,
  filtrerIncidents,
  incidentOuvert,
  obligationsIncident,
  prioriteIncident,
  syntheseIncidents,
  type FiltreIncidents,
  type Incident,
} from '@suivi/shared';
import { ConfirmDialog, DataTable, StatusChip } from '@suivi/ui';
import { TitreAide } from '../components/Explication';
import { ErrorAlert } from '../components/common';
import { ChargementLecture } from '../components/lecture';
import { ficheCliquable } from '../fiche-cliquable';
import { ChampChoix, ChampTexte, ChampZone, useModule } from '../historique/champs';
import { Chiffres } from '../historique/graphiques';
import { useCan } from '../session';
import { FenetreCreationIncident } from './CreationIncident';
import { BlocDeclarations } from './Declarations';
import { MentionEcheances, PastillePriorite, ResumeIncidentCharge } from './EnTeteIncident';
import type { Agir, Donnees } from './donnees';
import { FILTRES_RETEX, etatRetexIncident, type CleEtatRetex } from './etat-retex';
import { ETAT_QUALIFICATION } from './qualification';
import { QualificationGuidee } from './QualificationGuidee';
import { RetexIncident } from './Retex';

type Onglet = 'fiche' | 'qualification' | 'retex';
const ONGLETS: Onglet[] = ['fiche', 'qualification', 'retex'];
/** Lignes des obligations suivies par le bloc « Déclarations » (ADR 0105) : la liste reste identique, ces lignes y renvoient. */
const SUIVIES_PAR_DECLARATIONS = new Set(['Santé et HDS', 'NIS 2']);
const dateFr = (t: string) => (t ? `${t.slice(0, 10).split('-').reverse().join('/')} ${t.slice(11, 16)}` : '');
const Qualification = ({ k }: { k: string }) => <StatusChip etat={ETAT_QUALIFICATION[k] ?? 'neutre'}>{k}</StatusChip>;

/** `smsi` : périmètre affiché ; le registre n'en montre que les incidents et y crée les nouveaux (BUG-044). */
export function RegistreIncidents({ smsi }: { smsi?: string }) {
  const can = useCan(),
    modifiable = can('incidents', 'modifier'),
    [params, setParams] = useSearchParams(),
    { d, agir, erreur } = useModule<Donnees>(
      `incidents:${smsi ?? ''}`,
      smsi ? `/api/incidents?smsi=${smsi}` : '/api/incidents',
    ),
    [filtre, setFiltre] = useState<FiltreIncidents>('open'),
    [filtreRetex, setFiltreRetex] = useState<'tous' | CleEtatRetex>('tous'),
    [recherche, setRecherche] = useState(''),
    [creation, setCreation] = useState(false);
  const ouverte = d?.incidents.find((i) => i.id === params.get('incident')) ?? null;
  const ouvrir = (id: string | null) => setParams(id ? { incident: id } : {});
  // Recherche et filtres des listes (refonte Verre, 27/11/2026) : recherche dans la référence, l'intitulé et le texte de
  // la fiche ; RETEX en puces comptées sur les éléments du filtre choisi (Ouverts, Tous…), qui reste visible.
  const vue = d ? filtrerIncidents(d.incidents, filtre) : [];
  const liste = vue.filter(
    (i) =>
      (filtreRetex === 'tous' || etatRetexIncident(i).cle === filtreRetex) &&
      correspond(
        [i.id, i.title, i.desc, i.kind, i.cat, i.status, i.owner, i.reporter, i.actions, i.cause, i.retex],
        recherche,
      ),
  );
  const libellesRetex = new Map(FILTRES_RETEX.map((f) => [f.value as string, f.label]));
  const optionsRetex = compterPuces(vue, (i) => etatRetexIncident(i).cle, {
    ordre: FILTRES_RETEX.filter((f) => f.value !== 'tous').map((f) => f.value),
    libelle: (v) => libellesRetex.get(v) ?? v,
  }).filter((o) => o.value === filtreRetex || o.compte < vue.length);
  const s = d ? syntheseIncidents(d.incidents) : null;
  if (ouverte && d)
    return (
      <Stack>
        <ErrorAlert error={erreur} />
        <FicheIncident
          key={ouverte.id}
          i={ouverte}
          d={d}
          modifiable={modifiable}
          agir={agir}
          retour={() => ouvrir(null)}
        />
      </Stack>
    );
  return (
    <Stack>
      <ErrorAlert error={erreur} />
      <TitreAide titre={<Text className="texte-titre">Registre des incidents</Text>}>
        Incidents, événements et demandes. Ouvrez la fiche d’un incident pour le qualifier (qualification guidée),
        suivre ses obligations et conduire son retour d’expérience (chronologie et RETEX). La priorité suit la matrice
        ITIL impact × urgence. Les chiffres alimentent la revue de direction (entrée d 2), le tableau de bord et le
        rapport de pilotage du périmètre.
      </TitreAide>
      {modifiable && (
        <FenetreCreationIncident
          ouverte={creation}
          smsi={smsi}
          agir={agir}
          erreur={erreur}
          onFermer={() => setCreation(false)}
          onCree={(id) => {
            setCreation(false);
            ouvrir(id);
          }}
        />
      )}
      {s && (
        <Chiffres
          items={[
            { valeur: s.ouverts, libelle: 'ouverts' },
            { valeur: s.securiteOuverts, libelle: 'incidents de sécurité ouverts' },
            { valeur: s.clos, libelle: 'résolus ou clos' },
            { valeur: s.total, libelle: 'au total' },
          ]}
        />
      )}
      {/* Ajout au bout de la barre, après la recherche (décision du RSSI du 08/12/2026, « Au bout de la barre »). */}
      <BarreFiltres
        label="Incidents"
        ajout={modifiable && <Button onClick={() => setCreation(true)}>Ajouter un incident</Button>}
        total={d?.incidents.length ?? 0}
        affiches={liste.length}
        puces={[
          {
            cle: 'retex',
            libelle: 'RETEX',
            valeur: filtreRetex === 'tous' ? null : filtreRetex,
            options: optionsRetex,
            onChange: (v) => setFiltreRetex((v as CleEtatRetex | null) ?? 'tous'),
          },
        ]}
      >
        <SegmentedControl
          aria-label="Filtre du registre"
          value={filtre}
          onChange={(v) => setFiltre(v as FiltreIncidents)}
          data={[
            { value: 'open', label: 'Ouverts' },
            { value: 'sec', label: 'Incidents de sécurité' },
            { value: 'Incident', label: 'Incidents' },
            { value: 'Événement de sécurité', label: 'Événements de sécurité' },
            { value: 'Demande', label: 'Demandes' },
            { value: 'all', label: 'Tous' },
          ]}
        />
        <TextInput
          label="Rechercher dans les incidents"
          placeholder="Référence, intitulé, description…"
          value={recherche}
          onChange={(e) => setRecherche(e.currentTarget.value)}
        />
      </BarreFiltres>
      <DataTable label="Registre des incidents">
        <Table>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Réf.</Table.Th>
              <Table.Th>Détection</Table.Th>
              <Table.Th>Qualification</Table.Th>
              <Table.Th>Intitulé</Table.Th>
              <Table.Th>Priorité</Table.Th>
              <Table.Th>Statut</Table.Th>
              <Table.Th>RETEX</Table.Th>
              <Table.Th>Responsable</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {liste.map((i) => {
              const retex = etatRetexIncident(i);
              return (
                <Table.Tr key={i.id} {...ficheCliquable(() => ouvrir(i.id), `Afficher l’incident ${i.id}`)}>
                  <Table.Td className="incident-ref">
                    <Anchor className="texte-fort" component="button" type="button" onClick={() => ouvrir(i.id)}>
                      {i.id}
                    </Anchor>
                  </Table.Td>
                  <Table.Td>{dateFr(i.detectedAt)}</Table.Td>
                  <Table.Td className="incident-pastille">
                    <Qualification k={i.kind} />
                  </Table.Td>
                  <Table.Td>
                    {i.title ? <Surligne texte={i.title} recherche={recherche} /> : '(sans titre)'}
                    <Text size="xs" c="dimmed">
                      {i.cat}
                    </Text>
                  </Table.Td>
                  <Table.Td>
                    <PastillePriorite i={i} />
                  </Table.Td>
                  <Table.Td>
                    <StatusChip etat={incidentOuvert(i) ? 'attention' : 'succes'}>{i.status}</StatusChip>
                    {d && <MentionEcheances i={i} categorieEntite={d.categorieEntite} />}
                  </Table.Td>
                  <Table.Td className="incident-pastille">
                    <StatusChip etat={retex.ton}>{retex.libelle}</StatusChip>
                    {retex.enAttente > 0 && (
                      <Text size="xs" c="dimmed">
                        {retex.enAttente} à valider
                      </Text>
                    )}
                  </Table.Td>
                  <Table.Td>{i.owner || '–'}</Table.Td>
                </Table.Tr>
              );
            })}
            {/* « Aucun élément » seulement une fois le registre lu ; pendant la lecture, l'indicateur ; après un échec,
                l'alerte seule (finition du 06/12/2026, tous styles). */}
            {!liste.length && d && (
              <Table.Tr>
                <Table.Td colSpan={8}>Aucun élément.</Table.Td>
              </Table.Tr>
            )}
            {!d && !erreur && (
              <Table.Tr>
                <Table.Td colSpan={8}>
                  <ChargementLecture libelle="Chargement des incidents…" />
                </Table.Td>
              </Table.Tr>
            )}
          </Table.Tbody>
        </Table>
      </DataTable>
    </Stack>
  );
}

/* ------------------------------------------------------------------------------------------ fiche à onglets */
/** Confirmation de la suppression (F9) : ce qui part, ce qui reste. Le journal d'audit garde l'action « incident.deleted »,
    l'identifiant, l'auteur et l'heure (registre historique, `modifier`), sans le contenu de la fiche ; le serveur refuse la
    suppression d'un incident qui porte une déclaration envoyée ou écartée (ADR 0105). */
export const messageSuppression = (i: Pick<Incident, 'id' | 'title'>) =>
  `Supprimer ${i.id}${i.title ? ` « ${i.title} »` : ''} ? La fiche est retirée du registre avec sa qualification, ses ` +
  'obligations, sa chronologie et son RETEX, ainsi que ses déclarations réglementaires encore en préparation. ' +
  'Action irréversible : aucune annulation n’est possible. Le journal d’audit ne garde que la trace de la suppression ' +
  '(identifiant de l’incident, auteur, date et heure), pas le contenu de la fiche. La suppression est refusée si ' +
  'l’incident porte une déclaration envoyée ou écartée « non requise ».';

function FicheIncident({
  i,
  d,
  modifiable,
  agir,
  retour,
}: {
  i: Incident;
  d: Donnees;
  modifiable: boolean;
  agir: Agir;
  retour: () => void;
}) {
  const [params, setParams] = useSearchParams();
  const can = useCan();
  const onglet: Onglet = ONGLETS.includes(params.get('onglet') as Onglet) ? (params.get('onglet') as Onglet) : 'fiche';
  const allerA = (o: string | null) =>
    setParams(o && o !== 'fiche' ? { incident: i.id, onglet: o } : { incident: i.id }, { replace: true });
  const retex = etatRetexIncident(i);
  const [suppression, setSuppression] = useState(false);
  const supprimable = modifiable && can('incidents', 'supprimer');
  return (
    <Stack>
      <div>
        <Anchor component="button" type="button" size="sm" onClick={retour}>
          ← Registre des incidents
        </Anchor>
      </div>
      <Group justify="space-between" align="flex-start">
        <div>
          <Title order={2} size="h3">
            {i.id} — {i.title || '(sans titre)'}
          </Title>
          <Group gap="xs" mt="xs">
            <Qualification k={i.kind} />
            <StatusChip etat={retex.ton}>{`RETEX : ${retex.libelle.toLowerCase()}`}</StatusChip>
          </Group>
        </div>
        {supprimable && (
          <Menu position="bottom-end" withinPortal>
            <Menu.Target>
              <Button variant="default" aria-label={`Autres actions pour l’incident ${i.id}`}>
                Autres actions
              </Button>
            </Menu.Target>
            <Menu.Dropdown className="incident-autres-actions">
              <Menu.Item color="red" onClick={() => setSuppression(true)}>
                Supprimer l’incident
              </Menu.Item>
            </Menu.Dropdown>
          </Menu>
        )}
      </Group>
      {supprimable && (
        <ConfirmDialog
          opened={suppression}
          title="Supprimer l’incident"
          message={messageSuppression(i)}
          confirmLabel="Supprimer définitivement"
          onClose={() => setSuppression(false)}
          onConfirm={async () => {
            if ((await agir('DELETE', `/api/incidents/${encodeURIComponent(i.id)}`)) !== undefined) retour();
          }}
        />
      )}
      <ResumeIncidentCharge i={i} categorieEntite={d.categorieEntite} />
      <Tabs value={onglet} onChange={allerA} keepMounted={false}>
        <Tabs.List>
          <Tabs.Tab value="fiche">Fiche</Tabs.Tab>
          <Tabs.Tab value="qualification">Qualification guidée</Tabs.Tab>
          <Tabs.Tab value="retex">Chronologie et RETEX</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="fiche" pt="md">
          <ContenuFiche i={i} d={d} modifiable={modifiable} agir={agir} />
        </Tabs.Panel>
        <Tabs.Panel value="qualification" pt="md">
          <QualificationGuidee i={i} categorieEntite={d.categorieEntite} modifiable={modifiable} agir={agir} />
        </Tabs.Panel>
        <Tabs.Panel value="retex" pt="md">
          <RetexIncident incident={i} modifiable={modifiable} agir={agir} />
        </Tabs.Panel>
      </Tabs>
    </Stack>
  );
}

function ContenuFiche({ i, d, modifiable, agir }: { i: Incident; d: Donnees; modifiable: boolean; agir: Agir }) {
  const obligations = obligationsIncident(i.answers, i.kind, d.categorieEntite);
  const can = useCan();
  const maj = (champ: Record<string, unknown>) =>
    void agir('PATCH', `/api/incidents/${encodeURIComponent(i.id)}`, champ);
  return (
    <Stack>
      <ChampTexte label="Intitulé" value={i.title} disabled={!modifiable} onCommit={(v) => maj({ title: v })} />
      <div className="grille-formulaire">
        <div className="grille-formulaire__champs">
          <ChampTexte
            label="Détecté le"
            type="datetime-local"
            value={i.detectedAt}
            disabled={!modifiable}
            onCommit={(v) => maj({ detectedAt: v })}
          />
          <ChampTexte
            label="Signalé par"
            value={i.reporter}
            disabled={!modifiable}
            onCommit={(v) => maj({ reporter: v })}
          />
          <ChampTexte label="Responsable" value={i.owner} disabled={!modifiable} onCommit={(v) => maj({ owner: v })} />
          <ChampChoix
            label="Qualification"
            value={i.kind}
            options={QUALIFICATIONS_INCIDENT}
            disabled={!modifiable}
            onCommit={(v) => maj({ kind: v })}
          />
          <ChampChoix
            label="Catégorie"
            value={i.cat}
            options={CATEGORIES_INCIDENT}
            disabled={!modifiable}
            onCommit={(v) => maj({ cat: v })}
          />
          <ChampChoix
            label="Statut"
            value={i.status}
            options={STATUTS_INCIDENT}
            disabled={!modifiable}
            onCommit={(v) => maj({ status: v })}
          />
          <ChampChoix
            label="Impact"
            value={i.impact}
            options={NIVEAUX_INCIDENT}
            effacable
            disabled={!modifiable}
            onCommit={(v) => maj({ impact: v })}
          />
          <ChampChoix
            label="Urgence"
            value={i.urgency}
            options={NIVEAUX_INCIDENT}
            effacable
            disabled={!modifiable}
            onCommit={(v) => maj({ urgency: v })}
          />
          <div>
            <Text className="texte-moyen" size="sm">
              Priorité
            </Text>
            <Text className="texte-appuye">
              {prioriteIncident(i.impact, i.urgency) || 'Impact et urgence à renseigner'}
            </Text>
          </div>
          <ChampTexte
            label="Résolu le"
            type="datetime-local"
            value={i.resolvedAt}
            disabled={!modifiable}
            onCommit={(v) => maj({ resolvedAt: v })}
          />
        </div>
      </div>
      <ChampZone
        label="Description"
        lignes={3}
        value={i.desc}
        disabled={!modifiable}
        onCommit={(v) => maj({ desc: v })}
      />
      <ChampZone
        label="Actions menées"
        lignes={3}
        value={i.actions}
        disabled={!modifiable}
        onCommit={(v) => maj({ actions: v })}
      />
      <ChampZone label="Cause" value={i.cause} disabled={!modifiable} onCommit={(v) => maj({ cause: v })} />
      <ChampZone
        label="Retour d’expérience"
        value={i.retex}
        disabled={!modifiable}
        onCommit={(v) => maj({ retex: v })}
      />
      {obligations.length > 0 && (
        <Stack gap="xs">
          <Text className="texte-titre">Obligations à vérifier</Text>
          {obligations.map(([titre, detail], k) => (
            <Checkbox
              key={titre}
              checked={!!i.notified[String(k)]}
              disabled={!modifiable}
              label={
                <span>
                  <b>{titre}</b> : {detail}
                  {i.notified[String(k)] ? ` (traité le ${dateFr(i.notified[String(k)]!)})` : ''}
                  {SUIVIES_PAR_DECLARATIONS.has(titre) && (
                    <Text span size="sm" c="dimmed">
                      {' '}
                      Déclaration suivie dans le bloc « Déclarations » ci-dessous.
                    </Text>
                  )}
                </span>
              }
              onChange={(ev) =>
                void agir('PUT', `/api/incidents/${encodeURIComponent(i.id)}/obligations/${k}`, {
                  traitee: ev.currentTarget.checked,
                })
              }
            />
          ))}
        </Stack>
      )}
      <BlocDeclarations i={i} />
      {i.findingId ? (
        <Text size="sm">
          Action {i.findingId} ({(d.ecarts[i.findingId] ?? '').toLowerCase() || 'registre des écarts'})
        </Text>
      ) : (
        modifiable &&
        can('ecarts', 'modifier') && (
          <div>
            <Button
              variant="default"
              onClick={() => void agir('POST', `/api/incidents/${encodeURIComponent(i.id)}/action`)}
            >
              Créer une action dans le registre des écarts
            </Button>
          </div>
        )
      )}
    </Stack>
  );
}
