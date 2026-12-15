import { BarreFiltres } from '../components/BarreFiltres';
import { ActionIcon, Button, Menu, Select, Stack, Table, Text, TextInput } from '@mantine/core';
import { DataTable } from '@suivi/ui';
import {
  GRC_KINDS,
  GRC_LABELS,
  GRC_LIBELLES_AJOUT,
  GRC_MODULES,
  type GrcKind,
  type GrcObject,
  pluriel,
} from '@suivi/shared';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { get } from '../api';
import { ErrorAlert } from '../components/common';
import { useCan } from '../session';
import { ficheCliquable } from '../fiche-cliquable';
import { ActionDeTraitement } from '../grc/ActionDeTraitement';

/** Colonne ajoutée par une page entre l'intitulé et la version (registre des séries des tâches récurrentes). */
export interface ColonneRegistre {
  cle: string;
  titre: string;
  rendu: (o: GrcObject) => ReactNode;
}

export function Registry({
  smsi,
  fixedKind,
  onOpen,
  onEvaluation,
  onRelation,
  onCreate,
  choices,
  colonnes = [],
  actionsCompactes = false,
}: {
  smsi: string;
  choices?: GrcKind[];
  fixedKind?: GrcKind;
  onOpen: (o: GrcObject) => void;
  onEvaluation: (o: GrcObject) => void;
  onRelation: (ref: string) => void;
  onCreate?: (kind: GrcKind) => void;
  /** Colonnes propres à la page, entre l'intitulé et la version (sans effet ailleurs). */
  colonnes?: readonly ColonneRegistre[];
  /** « Autres actions » en bouton discret « ⋯ » (même nom accessible, même menu) ; par défaut, bouton écrit. */
  actionsCompactes?: boolean;
}) {
  const can = useCan(),
    [kind, setKind] = useState<GrcKind>(choices?.[0] ?? 'measure'),
    [search, setSearch] = useState(''),
    [traitement, setTraitement] = useState<GrcObject | null>(null);
  const k = fixedKind ?? kind;
  const list = useInfiniteQuery({
    queryKey: ['grc', smsi, 'objects', k, search],
    queryFn: ({ pageParam }) =>
      get<{ items: GrcObject[]; total: number; nextOffset: number | null }>(
        `/api/grc/${smsi}/objects?kind=${k}&search=${encodeURIComponent(search)}&offset=${pageParam}`,
      ),
    initialPageParam: 0,
    getNextPageParam: (p) => p.nextOffset ?? undefined,
    enabled: can(GRC_MODULES[k], 'lire'),
  });
  return (
    <Stack>
      {!fixedKind && (
        <Select
          allowDeselect={false}
          label="Type de fiche"
          value={kind}
          onChange={(v) => v && setKind(v as GrcKind)}
          data={(choices ?? GRC_KINDS)
            .filter((k) => !['framework', 'requirement'].includes(k) && can(GRC_MODULES[k], 'lire'))
            .map((k) => ({ value: k, label: GRC_LABELS[k] }))}
        />
      )}
      {/* L'ajout du type choisi va au bout de la barre (décision du RSSI du 08/12/2026, « Au bout de la barre »). */}
      <BarreFiltres
        label="Rechercher dans le registre"
        ajout={
          !fixedKind &&
          can(GRC_MODULES[k], 'modifier') && <Button onClick={() => onCreate?.(k)}>{GRC_LIBELLES_AJOUT[k]}</Button>
        }
      >
        <TextInput
          label="Rechercher dans le registre"
          value={search}
          onChange={(e) => setSearch(e.currentTarget.value)}
        />
      </BarreFiltres>
      <ErrorAlert error={list.error} />
      <Text size="sm">{pluriel(list.data?.pages[0]?.total ?? 0, 'fiche')}</Text>
      {/* Fiches en lignes de tableau, comme les registres du Pilotage : intitulé en titre de ligne, description et
          version en texte secondaire, ligne cliquable et commandes dans un menu (critique Verre, constat F65,
          11/12/2026). */}
      {!!list.data?.pages[0]?.items.length && (
        <DataTable label="Fiches du registre">
          <Table>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Intitulé</Table.Th>
                {colonnes.map((c) => (
                  <Table.Th key={c.cle}>{c.titre}</Table.Th>
                ))}
                <Table.Th>Version</Table.Th>
                <Table.Th>Actions</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {list.data.pages
                .flatMap((p) => p.items)
                .map((o) => (
                  <Table.Tr key={o.id} {...ficheCliquable(() => onOpen(o), `Afficher ${o.name}`)}>
                    <Table.Td>
                      <Text className="texte-titre">{o.name}</Text>
                      {!!o.data.description && (
                        <Text size="xs" c="dimmed" lineClamp={1}>
                          {String(o.data.description)}
                        </Text>
                      )}
                    </Table.Td>
                    {colonnes.map((c) => (
                      <Table.Td key={c.cle}>{c.rendu(o)}</Table.Td>
                    ))}
                    <Table.Td>
                      <Text size="sm">
                        Version {o.version} · {o.updatedBy}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <Menu position="bottom-end">
                        <Menu.Target>
                          {actionsCompactes ? (
                            <ActionIcon
                              variant="subtle"
                              className="registre-autres-actions"
                              aria-label={'Autres actions pour ' + o.name}
                              title="Autres actions"
                            >
                              <span aria-hidden="true">⋯</span>
                            </ActionIcon>
                          ) : (
                            <Button variant="subtle" size="xs" aria-label={'Autres actions pour ' + o.name}>
                              Autres actions
                            </Button>
                          )}
                        </Menu.Target>
                        <Menu.Dropdown>
                          <Menu.Item onClick={() => onOpen(o)}>Ouvrir la fiche</Menu.Item>
                          <Menu.Item onClick={() => onRelation('object:' + o.id)}>Liens et preuves</Menu.Item>
                          {o.kind === 'risk' && (
                            <Menu.Item onClick={() => onEvaluation(o)}>Apprécier / réévaluer</Menu.Item>
                          )}
                          {o.kind === 'treatment' && can('ecarts', 'modifier') && (
                            <Menu.Item onClick={() => setTraitement(o)}>Générer une action de traitement</Menu.Item>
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
      {list.hasNextPage && (
        <Button variant="light" onClick={() => void list.fetchNextPage()}>
          Charger les 50 suivantes
        </Button>
      )}
      {traitement && (
        <ActionDeTraitement
          key={traitement.id}
          smsi={smsi}
          traitement={traitement}
          opened
          onClose={() => setTraitement(null)}
          onCree={(action) => {
            setTraitement(null);
            onOpen(action);
          }}
        />
      )}
    </Stack>
  );
}
