import { Anchor, Card, Stack, Text, Table } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { Anneau, type PartGraphique } from '@suivi/ui';
import { get } from '../api';
import { ErrorAlert } from '../components/common';
interface Summary {
  total: number;
  closed?: number;
  overdue?: number;
  unassigned?: number;
  awaitingReview?: number;
}
/** Répartition graphique d'une section (UI-02) : uniquement des comptes calculés par le serveur, sans taux inventé. */
function parts(
  title: string,
  x: Summary & { pending?: number },
): { parts: PartGraphique[]; centre: string; sous: string } {
  const total = x.total;
  const retard = x.overdue ?? 0;
  if (title === 'Actions') {
    const closes = x.closed ?? 0;
    return {
      parts: [
        { libelle: 'Closes', valeur: closes, teinte: 'vert' },
        { libelle: 'En cours', valeur: Math.max(0, total - closes - retard), teinte: 'bleu' },
        { libelle: 'En retard', valeur: retard, teinte: 'rouge' },
      ],
      centre: String(total),
      sous: 'actions',
    };
  }
  if (title === 'Contrôles') {
    const nonRealises = x.pending ?? 0;
    return {
      parts: [
        { libelle: 'Réalisés', valeur: Math.max(0, total - nonRealises), teinte: 'vert' },
        { libelle: 'Non réalisés', valeur: nonRealises, teinte: 'orange' },
      ],
      centre: String(total),
      sous: 'contrôles',
    };
  }
  const aValider = x.awaitingReview ?? 0;
  return {
    parts: [
      {
        libelle: title === 'Risques' ? 'Appréciation validée' : 'Validées',
        valeur: Math.max(0, total - aValider),
        teinte: 'vert',
      },
      { libelle: 'À valider', valeur: aValider, teinte: 'orange' },
    ],
    centre: String(total),
    sous: title.toLowerCase(),
  };
}

/** Carte « Référentiels activés » sans ligne : un message et le chemin de la Bibliothèque, jamais un tableau vide (critique
    « Verre » du 08/12/2026, F18, tous styles). La carte n'est envoyée qu'à qui peut lire la conformité. */
export function ReferentielsVides() {
  return (
    <Stack gap="2xs">
      <Text>Aucun référentiel activé.</Text>
      <Text size="sm" c="dimmed">
        Les référentiels se rattachent au périmètre depuis la{' '}
        <Anchor component={Link} to="/pilotage/bibliotheque">
          Bibliothèque de référentiels
        </Anchor>
        .
      </Text>
    </Stack>
  );
}

/** Comptes déjà écrits par l'anneau (centre et légende) : ils ne sont pas répétés en lignes sous la carte (critique
    Verre, constat F52, 11/12/2026). Restent les comptes que l'anneau ne montre pas (sans responsable, en retard). */
const DANS_L_ANNEAU: Record<'Actions' | 'Risques' | 'Contrôles' | 'Preuves', string[]> = {
  Actions: ['total', 'closed', 'overdue'],
  Risques: ['total', 'awaitingReview'],
  Contrôles: ['total', 'pending'],
  Preuves: ['total', 'awaitingReview'],
};

export function Overview({ smsi }: { smsi: string }) {
  const data = useQuery({
    queryKey: ['grc', smsi, 'dashboard'],
    queryFn: () =>
      get<{
        display: { showOverdue: boolean; showUnvalidated: boolean };
        sections: {
          tasks?: { summary: Summary };
          risks?: Summary;
          controls?: Summary;
          evidence?: Summary;
          frameworks?: { id: string; name: string; version: number; requirements: number }[];
        };
      }>(`/api/grc/${smsi}/dashboard`),
  });
  const sections = data.data?.sections;
  const labels: Record<string, string> = {
    total: 'Total',
    closed: 'Closes',
    overdue: 'En retard',
    unassigned: 'Sans responsable',
    awaitingReview: 'À valider',
    pending: 'Non réalisés',
  };
  return (
    <Stack>
      <ErrorAlert error={data.error} />
      <Text>Résultats issus de vos registres et référentiels, selon vos droits d’accès.</Text>
      <div className="grc-dashboard-grid">
        {(
          [
            ['Actions', sections?.tasks?.summary],
            ['Risques', sections?.risks],
            ['Contrôles', sections?.controls],
            ['Preuves', sections?.evidence],
          ] as const
        )
          .filter(([, s]) => s)
          .map(([title, summary]) => (
            <Card key={title} withBorder>
              <Stack>
                <Text className="texte-titre">{title}</Text>
                {(() => {
                  const g = parts(title, summary as Summary & { pending?: number });
                  return <Anneau titre={title} parts={g.parts} centre={g.centre} sousCentre={g.sous} />;
                })()}
                {Object.entries(summary!)
                  .filter(
                    ([key]) =>
                      !DANS_L_ANNEAU[title].includes(key) &&
                      (key !== 'overdue' || data.data?.display.showOverdue) &&
                      (key !== 'awaitingReview' || data.data?.display.showUnvalidated),
                  )
                  .map(([key, value]) => (
                    <Text key={key}>
                      {labels[key] ?? key} : {value}
                    </Text>
                  ))}
              </Stack>
            </Card>
          ))}
      </div>
      {sections?.frameworks && (
        <Card withBorder>
          <Stack>
            <Text className="texte-titre">Référentiels activés</Text>
            {sections.frameworks.length === 0 ? (
              <ReferentielsVides />
            ) : (
              <Table.ScrollContainer
                minWidth={600}
                scrollAreaProps={{
                  viewportProps: {
                    tabIndex: 0,
                    role: 'region',
                    'aria-label': 'Tableau, défilement horizontal possible',
                  },
                }}
              >
                <Table>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>Référentiel</Table.Th>
                      <Table.Th>Version</Table.Th>
                      <Table.Th>Exigences</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {sections.frameworks.map((f) => (
                      <Table.Tr key={f.id}>
                        <Table.Td>{f.name}</Table.Td>
                        <Table.Td>{f.version}</Table.Td>
                        <Table.Td>{f.requirements}</Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Table.ScrollContainer>
            )}
          </Stack>
        </Card>
      )}
    </Stack>
  );
}
