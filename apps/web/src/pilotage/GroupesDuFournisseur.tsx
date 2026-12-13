/* Fiche du fournisseur, onglet « Machines et responsabilités » : groupes de machines maintenus par le fournisseur (maquette
   validée par le RSSI le 23/11/2026 ; route du lot GRP-MACHINES, ADR 0100). Sans aucun détail de machine : nom et description
   du groupe, machines que la personne lit, mention quand d'autres lui échappent, failles critiques ouvertes de ces seules
   machines (décision du RSSI du 23/11/2026), lien vers le parc filtré sur le groupe. Section affichée seulement avec le droit
   de lire le module Vulnérabilités ; le rattachement se fait depuis la fenêtre du groupe. Style « Verre » (dessin validé
   par le RSSI le 27/11/2026) : mêmes informations en cartes (nom, machines, failles critiques ouvertes, « Voir le parc »).
   « Voir le parc » quitte la fiche : avec des modifications non enregistrées, il demande d'abord confirmation (critique de la
   fiche « Verre », lot 1). */
import { Stack, Table, Text, Title, VisuallyHidden } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router';
import type { GroupesDuFournisseur } from '@suivi/shared';
import { DataTable } from '@suivi/ui';
import { ApiError, get } from '../api';
import { ErrorAlert } from '../components/common';
import { useCan } from '../session';
import { useEditionFiche } from './edition-fiche';

export const urlGroupesDuFournisseur = (id: string) =>
  `/api/vulnerabilites/fournisseurs/${encodeURIComponent(id)}/groupes`;
export const lienParcDuGroupe = (id: string) => `/vulnerabilites/machines?groupe=${encodeURIComponent(id)}`;

/** Nombre de machines lues, avec la mention des machines hors de la lecture de la personne (sans nombre). */
export function libelleMachinesLues(n: number, horsLecture: boolean): string {
  const base = `${n} machine${n > 1 ? 's' : ''}`;
  return horsLecture ? `${base} (d’autres hors de votre lecture)` : base;
}

/** Module désactivé (409) ou droit retiré entre-temps (403) : la section se tait plutôt que d'afficher une erreur. */
const silencieuse = (e: unknown) => e instanceof ApiError && (e.status === 403 || e.status === 409);

/** Failles critiques ouvertes : « 1 faille critique ouverte », « 3 failles critiques ouvertes ». */
export const libelleFaillesCritiques = (n: number) =>
  n > 1 ? 'failles critiques ouvertes' : 'faille critique ouverte';

export function GroupesDuFournisseurSection({
  fournisseurId,
  cartes = false,
}: {
  fournisseurId: string;
  /** Présentation en cartes (style « Verre »). */
  cartes?: boolean;
}) {
  const can = useCan();
  const edition = useEditionFiche();
  const navigate = useNavigate();
  const visible = can('vulnerabilites', 'lire') && can('fournisseurs', 'lire');
  const q = useQuery({
    queryKey: ['vulnerabilites', 'groupes', 'fournisseur', fournisseurId],
    queryFn: () => get<GroupesDuFournisseur>(urlGroupesDuFournisseur(fournisseurId)),
    enabled: visible,
    retry: false,
  });
  if (!visible || (q.isError && silencieuse(q.error))) return null;
  const groupes = q.data?.groupes ?? [];
  return (
    <Stack gap="xs">
      {cartes ? (
        /* Style « Verre » : étiquette de section de la fiche (même échelle que les autres onglets), aide raccourcie. */
        <>
          <h3 className="fsv-etiquette">Groupes de machines maintenus</h3>
          <p className="fsv-texte">Rattachez un groupe depuis Vulnérabilités › Machines.</p>
        </>
      ) : (
        <>
          <Title order={3} size="h5">
            Groupes de machines maintenus
          </Title>
          <Text size="sm" c="dimmed">
            Le rattachement d’un groupe à ce fournisseur se fait depuis la fenêtre du groupe (Vulnérabilités ›
            Machines).
          </Text>
        </>
      )}
      <ErrorAlert error={q.isError ? q.error : null} />
      {q.isSuccess && !groupes.length && (
        <Text size="sm">Aucun groupe de machines n’est rattaché à ce fournisseur.</Text>
      )}
      {groupes.length > 0 && cartes && (
        <ul className="fsv-groupes" aria-label="Groupes de machines maintenus par le fournisseur">
          {groupes.map((g) => (
            <li className="fsv-groupe" key={g.id}>
              <div className="fsv-groupe__nom">
                <strong>{g.nom}</strong>
                <span>{libelleMachinesLues(g.machinesLues, g.horsLecture)}</span>
                {g.description && <span>{g.description}</span>}
              </div>
              <p className="fsv-groupe__failles" data-tone={g.faillesCritiquesOuvertes ? 'bad' : 'good'}>
                <span className="fsv-groupe__nombre">{g.faillesCritiquesOuvertes}</span>
                <span>{libelleFaillesCritiques(g.faillesCritiquesOuvertes)}</span>
              </p>
              <Link
                to={lienParcDuGroupe(g.id)}
                aria-label={`Voir le parc du groupe « ${g.nom} »`}
                onClick={(e) => {
                  // Ouverture dans un nouvel onglet (touche ou clic du milieu) : la fiche reste ouverte, rien à confirmer.
                  if (!edition?.modifiee || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                  e.preventDefault();
                  edition.quitter(() => void navigate(lienParcDuGroupe(g.id)));
                }}
              >
                Voir le parc
              </Link>
            </li>
          ))}
        </ul>
      )}
      {groupes.length > 0 && !cartes && (
        <DataTable label="Groupes de machines maintenus par le fournisseur">
          <Table>
            <Table.Thead>
              <Table.Tr>
                <Table.Th scope="col">Groupe</Table.Th>
                <Table.Th scope="col">Machines</Table.Th>
                <Table.Th scope="col">Failles critiques ouvertes</Table.Th>
                <Table.Th scope="col">
                  <VisuallyHidden>Parc</VisuallyHidden>
                </Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {groupes.map((g) => (
                <Table.Tr key={g.id}>
                  <Table.Th scope="row">
                    {g.nom}
                    {g.description && (
                      <Text size="xs" c="dimmed">
                        {g.description}
                      </Text>
                    )}
                  </Table.Th>
                  <Table.Td>{libelleMachinesLues(g.machinesLues, g.horsLecture)}</Table.Td>
                  <Table.Td>
                    <Text
                      className={g.faillesCritiquesOuvertes ? 'texte-fort' : undefined}
                      size="sm"
                      c={g.faillesCritiquesOuvertes ? 'red' : undefined}
                    >
                      {g.faillesCritiquesOuvertes}
                    </Text>
                  </Table.Td>
                  <Table.Td>
                    <Link to={lienParcDuGroupe(g.id)} aria-label={`Voir le parc du groupe « ${g.nom} »`}>
                      Voir le parc
                    </Link>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </DataTable>
      )}
    </Stack>
  );
}
