/* Page « Métriques » (ADR 0123) : les chiffres bruts relevés en validant les tâches récurrentes. Un clic sur une ligne montre
   l'évolution ; le menu « ⋮ » au bout de la ligne porte les autres actions. La cible et la formule restent dans l'indicateur. */
import { ActionIcon, Button, Group, Menu, Modal, Stack, Table, Text, TextInput, UnstyledButton } from '@mantine/core';
import { formatNombreUnite, type Metrique, type MetriqueDto } from '@suivi/shared';
import { DataTable } from '@suivi/ui';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { api } from '../api';
import { ErrorAlert } from '../components/common';
import { dateLongue } from '../components/trace-courbe';
import { actualiserObjectifsEtProcessus } from '../processus/actualisation';
import { useCan } from '../session';
import { FenetreEvolution } from './EvolutionMetrique';
import { METRIQUES_KEY, nomEtUnite, useMetriques } from './metriques';

/** « Taux (copie) », puis « Taux (copie 2) » : un nom ne sert qu'une fois par périmètre. */
export function nomDeCopie(nom: string, metriques: readonly Metrique[]): string {
  const pris = new Set(metriques.map((m) => m.nom.toLocaleLowerCase('fr')));
  for (let k = 1; ; k++) {
    const suffixe = k === 1 ? ' (copie)' : ` (copie ${k})`;
    const essai = nom.slice(0, 120 - suffixe.length) + suffixe;
    if (!pris.has(essai.toLocaleLowerCase('fr'))) return essai;
  }
}

type Fiche = { id?: string; nom: string; unite: string };
type Fenetre =
  | { type: 'fiche'; fiche: Fiche }
  | { type: 'evolution'; metrique: MetriqueDto }
  | { type: 'suppression'; metrique: MetriqueDto }
  | null;

function FicheMetrique({ smsi, fiche, onClose }: { smsi: string; fiche: Fiche; onClose: () => void }) {
  const qc = useQueryClient();
  const [nom, setNom] = useState(fiche.nom);
  const [unite, setUnite] = useState(fiche.unite);
  const [erreur, setErreur] = useState<unknown>(null);
  const [envoi, setEnvoi] = useState(false);
  const enregistrer = async () => {
    setEnvoi(true);
    setErreur(null);
    try {
      const url = `/api/grc/${smsi}/pilotage/metriques`;
      await (fiche.id
        ? api('PUT', `${url}/${fiche.id}`, { body: { nom, unite } })
        : api('POST', url, { body: { nom, unite } }));
      await qc.invalidateQueries({ queryKey: METRIQUES_KEY(smsi) });
      onClose();
    } catch (e) {
      setErreur(e);
      setEnvoi(false);
    }
  };
  return (
    <Modal
      opened
      onClose={onClose}
      centered
      closeOnClickOutside={false}
      title={fiche.id ? 'Modifier la métrique' : 'Créer une métrique'}
      classNames={{ content: 'metrique-fiche' }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void enregistrer();
        }}
      >
        <Stack gap="md">
          <ErrorAlert error={erreur} />
          <TextInput
            label="Nom"
            data-autofocus
            required
            maxLength={120}
            value={nom}
            onChange={(e) => setNom(e.currentTarget.value)}
          />
          <TextInput
            label="Unité (facultatif)"
            placeholder="%, jours…"
            className="metrique-fiche__unite"
            maxLength={20}
            value={unite}
            onChange={(e) => setUnite(e.currentTarget.value)}
          />
          <Text size="sm" c="dimmed">
            {fiche.id
              ? 'Les relevés et les formules sont conservés.'
              : 'Associez-la ensuite à une tâche récurrente : sa valeur sera demandée à la validation.'}
          </Text>
          <Group justify="flex-end" className="fenetre-actions">
            <Button variant="default" onClick={onClose}>
              Annuler
            </Button>
            <Button type="submit" loading={envoi} disabled={!nom.trim()}>
              Enregistrer
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}

function Suppression({ smsi, metrique: m, onClose }: { smsi: string; metrique: MetriqueDto; onClose: () => void }) {
  const qc = useQueryClient();
  const [erreur, setErreur] = useState<unknown>(null);
  const [envoi, setEnvoi] = useState(false);
  const bloquee = m.indicateurs.length > 0;
  const supprimer = async () => {
    setEnvoi(true);
    try {
      await api('DELETE', `/api/grc/${smsi}/pilotage/metriques/${m.id}?confirm=SUPPRIMER`);
      await qc.invalidateQueries({ queryKey: ['grc', smsi] });
      onClose();
    } catch (e) {
      setErreur(e);
      setEnvoi(false);
    }
  };
  return (
    <Modal
      opened
      onClose={onClose}
      centered
      title={`Supprimer « ${m.nom} »`}
      classNames={{ content: 'metrique-fiche' }}
    >
      <Stack gap="md">
        <ErrorAlert error={erreur} />
        <Text>
          {bloquee
            ? `Cette métrique sert à calculer : ${m.indicateurs.map((i) => i.nom).join(', ')}. Modifiez d’abord la formule de l’indicateur.`
            : `${m.releves > 1 ? `Ses ${m.releves} relevés seront effacés` : m.releves ? 'Son relevé sera effacé' : 'Elle n’a aucun relevé'}${m.taches.length ? ', et la tâche ne la demandera plus' : ''}. Le journal des validations garde les valeurs saisies.`}
        </Text>
        <Group justify="flex-end" className="fenetre-actions">
          <Button variant="default" onClick={onClose}>
            {bloquee ? 'Fermer' : 'Annuler'}
          </Button>
          {!bloquee && (
            <Button color="red" loading={envoi} onClick={() => void supprimer()}>
              Supprimer
            </Button>
          )}
        </Group>
      </Stack>
    </Modal>
  );
}

const noms = (l: { id: string; nom: string }[], aucun: string) =>
  l.length ? l.map((x) => <div key={x.id}>{x.nom}</div>) : <span className="metriques-vide">{aucun}</span>;

export function Metriques({ smsi }: { smsi: string }) {
  const can = useCan();
  const modifiable = can('pilotage', 'modifier');
  const supprimable = can('pilotage', 'supprimer');
  const qc = useQueryClient();
  const navigate = useNavigate();
  const q = useMetriques(smsi);
  const [fenetre, setFenetre] = useState<Fenetre>(null);
  const [erreur, setErreur] = useState<unknown>(null);
  const fermer = () => setFenetre(null);
  const creerIndicateur = async (m: MetriqueDto) => {
    setErreur(null);
    try {
      const r = await api<{ id: string }>('POST', `/api/grc/${smsi}/pilotage/objectifs/indicators`, {
        body: { name: m.nom, formule: `{${m.id}}`, unite: m.unite },
      });
      await actualiserObjectifsEtProcessus(qc, smsi);
      void navigate(`/pilotage/indicateurs?fiche=${encodeURIComponent(r.id)}`);
    } catch (e) {
      setErreur(e);
    }
  };
  return (
    <Stack className="metriques-page">
      <Group justify="space-between">
        <Text size="sm">Les valeurs brutes relevées en validant les tâches récurrentes.</Text>
        {modifiable && (
          <Button onClick={() => setFenetre({ type: 'fiche', fiche: { nom: '', unite: '' } })}>
            Créer une métrique
          </Button>
        )}
      </Group>
      <ErrorAlert error={erreur ?? q.error} />
      {q.data && !q.data.length && <Text>Aucune métrique dans ce périmètre.</Text>}
      {!!q.data?.length && (
        <DataTable label="Métriques du périmètre">
          <Table highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Métrique</Table.Th>
                <Table.Th>Relevée par</Table.Th>
                <Table.Th>Dernière valeur</Table.Th>
                <Table.Th>Date</Table.Th>
                <Table.Th>Relevés</Table.Th>
                <Table.Th>Utilisée dans</Table.Th>
                <Table.Th>
                  <span className="sr-only">Actions</span>
                </Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {q.data.map((m) => (
                <Table.Tr
                  key={m.id}
                  className="metriques-ligne"
                  onClick={() => setFenetre({ type: 'evolution', metrique: m })}
                >
                  <Table.Td>
                    <UnstyledButton className="metriques-ligne__nom" aria-label={`Voir l’évolution : ${m.nom}`}>
                      {nomEtUnite(m)}
                    </UnstyledButton>
                  </Table.Td>
                  <Table.Td>{noms(m.taches, 'Aucune tâche')}</Table.Td>
                  <Table.Td>
                    {m.dernier ? (
                      <strong>{formatNombreUnite(m.dernier.valeur, m.unite)}</strong>
                    ) : (
                      <span className="metriques-vide">Aucune</span>
                    )}
                  </Table.Td>
                  <Table.Td>{m.dernier && dateLongue(m.dernier.date)}</Table.Td>
                  <Table.Td>{m.releves}</Table.Td>
                  <Table.Td>{noms(m.indicateurs, 'Aucun indicateur')}</Table.Td>
                  {/* Le menu s'ouvre sans ouvrir l'évolution de la ligne. */}
                  <Table.Td className="metriques-ligne__menu" onClick={(e) => e.stopPropagation()}>
                    <Menu position="bottom-end" withinPortal width={260}>
                      <Menu.Target>
                        <ActionIcon variant="subtle" color="gray" size="lg" aria-label={`Actions pour ${m.nom}`}>
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                            <circle cx="12" cy="5" r="2" />
                            <circle cx="12" cy="12" r="2" />
                            <circle cx="12" cy="19" r="2" />
                          </svg>
                        </ActionIcon>
                      </Menu.Target>
                      <Menu.Dropdown>
                        <Menu.Item onClick={() => setFenetre({ type: 'evolution', metrique: m })}>
                          Voir l’évolution
                        </Menu.Item>
                        {modifiable && (
                          <>
                            <Menu.Item onClick={() => setFenetre({ type: 'fiche', fiche: m })}>Modifier</Menu.Item>
                            <Menu.Item
                              onClick={() =>
                                setFenetre({
                                  type: 'fiche',
                                  fiche: { nom: nomDeCopie(m.nom, q.data), unite: m.unite },
                                })
                              }
                            >
                              Dupliquer cette métrique
                            </Menu.Item>
                            <Menu.Item onClick={() => void creerIndicateur(m)}>Créer un indicateur</Menu.Item>
                          </>
                        )}
                        {supprimable && (
                          <Menu.Item color="red" onClick={() => setFenetre({ type: 'suppression', metrique: m })}>
                            Supprimer
                          </Menu.Item>
                        )}
                      </Menu.Dropdown>
                    </Menu>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </DataTable>
      )}
      {fenetre?.type === 'evolution' && <FenetreEvolution smsi={smsi} metrique={fenetre.metrique} onClose={fermer} />}
      {fenetre?.type === 'fiche' && <FicheMetrique smsi={smsi} fiche={fenetre.fiche} onClose={fermer} />}
      {fenetre?.type === 'suppression' && <Suppression smsi={smsi} metrique={fenetre.metrique} onClose={fermer} />}
    </Stack>
  );
}
