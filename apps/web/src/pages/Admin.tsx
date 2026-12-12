import { BarreFiltres } from '../components/BarreFiltres';
/* Administration : utilisateurs, groupes, rôles, sessions, journal d'audit, instantanés, import legacy, système.
   Chaque onglet n'apparaît qu'avec la permission correspondante (le serveur contrôle chaque appel). */
import { Alert, Badge, Button, Card, Group, Stack, Table, Tabs, Text, TextInput, Title } from '@mantine/core';
import { type SystemeOut, pourcentage, pluriel } from '@suivi/shared';
import { PageHeader, StatusChip, type Etat } from '@suivi/ui';
import { notifications } from '@mantine/notifications';
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { adresseActuelle } from '../anciennes-adresses';
import { api, download, errorMessage, get } from '../api';
import { ConfirmButton, ErrorAlert, fmtDate, fmtOctets, PresenceBar } from '../components/common';
import { repartitionLignes } from '../components/repartition';
import { adresseAudit, libelleActionAudit, libelleCibleAudit } from '../journal-audit';
import { usePresence } from '../realtime';
import { useCan } from '../session';
import { GroupsPanel, RolesPanel, UsersPanel } from './AdminAccess';
import { FonctionsPanel } from './AdminFonctions';
import { ImportPanel } from './AdminImport';
import { ImportTenacyPanel } from './AdminImportTenacy';
import { MursPanel } from './AdminMurs';
import { BackupsPanel } from './AdminBackups';
import { ModulesPanel } from './AdminModules';
import { UpdatesPanel } from '../components/Updates';
import { OperationsPanel } from './AdminOperations';
import { PolitiqueSauvegardesPanel } from './AdminPolitiqueSauvegardes';

const TABS = [
  ['users', 'Utilisateurs', 'administration'],
  ['groups', 'Groupes', 'administration'],
  ['fonctions', 'Fonctions', 'administration'],
  ['roles', 'Rôles', 'administration'],
  ['sessions', 'Sessions', 'administration'],
  ['audit', 'Journal', 'administration'],
  ['versions', 'Versions', 'administration'],
  ['murs', 'Écrans muraux', 'administration'],
  ['import', 'Import des données historiques', 'import_export'],
  ['system', 'Système', 'administration'],
] as const;

/** Ancien écran Administration en onglets. Depuis la critique Verre (constat F86, 12/12/2026), il n'est plus servi qu'à
    /admin/system, dont la synthèse d'exploitation n'a pas de carte ; les autres onglets ouvrent la carte correspondante
    (anciennes-adresses.tsx), directement depuis la barre d'onglets. */
export function AdminPage() {
  const can = useCan();
  const tabs = TABS.filter(([, , m]) => can(m, 'lire'));
  const params = useParams();
  const tab = tabs.some(([k]) => k === params.tab) ? params.tab! : (tabs[0]?.[0] ?? 'users');
  const nav = useNavigate();
  usePresence(`admin/${tab}`);
  return (
    <Stack className="page">
      <PageHeader title="Administration" actions={<PresenceBar resource="admin" />} />
      <Tabs value={tab} onChange={(v) => v && nav(adresseActuelle(`/admin/${v}`))} keepMounted={false}>
        <Tabs.List>
          {tabs.map(([k, l]) => (
            <Tabs.Tab key={k} value={k}>
              {l}
            </Tabs.Tab>
          ))}
        </Tabs.List>
        <Tabs.Panel value="users" pt="md">
          <UsersPanel />
        </Tabs.Panel>
        <Tabs.Panel value="groups" pt="md">
          <GroupsPanel />
        </Tabs.Panel>
        <Tabs.Panel value="fonctions" pt="md">
          <FonctionsPanel />
        </Tabs.Panel>
        <Tabs.Panel value="roles" pt="md">
          <RolesPanel />
        </Tabs.Panel>
        <Tabs.Panel value="sessions" pt="md">
          <Sessions />
        </Tabs.Panel>
        <Tabs.Panel value="audit" pt="md">
          <Audit />
        </Tabs.Panel>
        <Tabs.Panel value="versions" pt="md">
          <InstantanesEtat />
        </Tabs.Panel>
        <Tabs.Panel value="murs" pt="md">
          <MursPanel />
        </Tabs.Panel>
        <Tabs.Panel value="import" pt="md">
          <Stack gap="xl">
            <ImportPanel />
            <ImportTenacyPanel />
          </Stack>
        </Tabs.Panel>
        <Tabs.Panel value="system" pt="md">
          <System />
        </Tabs.Panel>
      </Tabs>
    </Stack>
  );
}

/* ---------------------------------------------------------------- Sessions */
interface AdminSession {
  id: string;
  username: string;
  ip: string | null;
  user_agent: string;
  mfa_ok: boolean;
  created_at: string;
  last_seen_at: string;
  current: boolean;
}
export function Sessions() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['admin', 'sessions'], queryFn: () => get<AdminSession[]>('/api/admin/sessions') });
  return (
    <Card withBorder p={0}>
      <ErrorAlert error={q.error} />
      <div className="table-wrap" role="region" aria-label="Comptes" tabIndex={0}>
        <Table>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Compte</Table.Th>
              <Table.Th>Navigateur</Table.Th>
              <Table.Th>IP</Table.Th>
              <Table.Th>Activité</Table.Th>
              <Table.Th />
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {(q.data ?? []).map((s) => (
              <Table.Tr key={s.id}>
                <Table.Td>
                  {s.username} {s.current && <Badge size="xs">vous</Badge>}{' '}
                  {!s.mfa_ok && (
                    <Badge size="xs" color="orange">
                      Second facteur non validé
                    </Badge>
                  )}
                </Table.Td>
                <Table.Td>{s.user_agent.slice(0, 60)}</Table.Td>
                <Table.Td className="mono">{adresseAudit(s.ip)}</Table.Td>
                <Table.Td className="nowrap">{fmtDate(s.last_seen_at)}</Table.Td>
                <Table.Td>
                  {!s.current && (
                    <Button
                      size="compact-sm"
                      variant="light"
                      color="red"
                      onClick={() =>
                        api('DELETE', `/api/admin/sessions/${s.id}`).then(() =>
                          qc.invalidateQueries({ queryKey: ['admin', 'sessions'] }),
                        )
                      }
                    >
                      Fermer
                    </Button>
                  )}
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </div>
    </Card>
  );
}

/* ---------------------------------------------------------------- Journal d'audit */
interface AuditRow {
  id: number;
  ts: string;
  username: string;
  ip: string | null;
  action: string;
  target: string;
  details: Record<string, unknown>;
}
const PAGE_AUDIT = 200;
export function Audit() {
  const can = useCan();
  const vide = { q: '', from: '', to: '', user: '' };
  const [saisie, setSaisie] = useState(vide);
  const [filtres, setFiltres] = useState(vide);
  const critere = (f: typeof vide) => new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString();
  const r = useInfiniteQuery({
    queryKey: ['admin', 'audit', filtres],
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      get<AuditRow[]>(
        `/api/admin/audit?limit=${PAGE_AUDIT}${pageParam ? `&before=${pageParam}` : ''}${critere(filtres) ? `&${critere(filtres)}` : ''}`,
      ),
    // Page pleine : il reste peut-être des entrées plus anciennes (la dernière page lue donne le curseur).
    getNextPageParam: (derniere) => (derniere.length === PAGE_AUDIT ? derniere[derniere.length - 1]!.id : undefined),
  });
  const lignes = r.data?.pages.flat() ?? [];
  const exporter = (format: 'csv' | 'json') =>
    download(
      `/api/admin/audit?format=${format}${format === 'json' ? '&export=1' : ''}${critere(filtres) ? `&${critere(filtres)}` : ''}`,
    );
  return (
    <Stack>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setFiltres(saisie);
        }}
      >
        <BarreFiltres label="Journal d’audit">
          <TextInput
            label="Rechercher"
            placeholder="compte, action, cible, IP"
            value={saisie.q}
            onChange={(e) => setSaisie({ ...saisie, q: e.currentTarget.value })}
          />
          <TextInput
            label="Compte"
            placeholder="identifiant exact"
            value={saisie.user}
            onChange={(e) => setSaisie({ ...saisie, user: e.currentTarget.value })}
          />
          <TextInput
            label="Du"
            type="date"
            value={saisie.from}
            onChange={(e) => setSaisie({ ...saisie, from: e.currentTarget.value })}
          />
          <TextInput
            label="Au"
            type="date"
            value={saisie.to}
            onChange={(e) => setSaisie({ ...saisie, to: e.currentTarget.value })}
          />
          <Button type="submit" variant="default">
            Filtrer
          </Button>
          <Button
            variant="subtle"
            onClick={() => {
              setSaisie(vide);
              setFiltres(vide);
            }}
          >
            Réinitialiser
          </Button>
        </BarreFiltres>
      </form>
      {can('administration', 'exporter') && (
        <Group>
          <Button variant="light" onClick={() => exporter('csv')}>
            Exporter en CSV
          </Button>
          <Button variant="light" onClick={() => exporter('json')}>
            Exporter en JSON
          </Button>
          <Text size="sm" c="dimmed">
            Les exports reprennent les filtres ci-dessus et sont limités aux 5 000 entrées les plus récentes : resserrez
            la période si le fichier atteint cette taille. Chaque export est tracé.
          </Text>
        </Group>
      )}
      <Text size="sm" c="dimmed">
        Journal en ajout seul : aucune entrée ne peut être modifiée ni supprimée. Les journaux techniques du serveur se
        consultent dans la carte « Journaux techniques » de la Configuration système.
      </Text>
      <ErrorAlert error={r.error} />
      <Text size="sm">
        {pluriel(lignes.length, 'entrée affichée', 'entrées affichées')}
        {r.hasNextPage ? ' ; d’autres, plus anciennes, restent à charger' : ''}.
      </Text>
      <Card withBorder p={0}>
        <div className="table-wrap" role="region" aria-label="Journal" tabIndex={0}>
          <Table striped>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Date</Table.Th>
                <Table.Th>Compte</Table.Th>
                <Table.Th>Action</Table.Th>
                <Table.Th>Cible</Table.Th>
                <Table.Th>IP</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {lignes.map((a) => (
                <Table.Tr key={a.id}>
                  <Table.Td className="nowrap">{fmtDate(a.ts)}</Table.Td>
                  <Table.Td>{a.username}</Table.Td>
                  {/* Critique Verre, constat F33 (11/12/2026) : phrase française ; le code et la cible techniques restent en
                      info-bulle (et dans les exports), l'adresse perd son masque /32. */}
                  <Table.Td title={a.action}>{libelleActionAudit(a.action)}</Table.Td>
                  <Table.Td title={a.target || undefined}>{libelleCibleAudit(a.target, a.details)}</Table.Td>
                  <Table.Td className="mono">{adresseAudit(a.ip)}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </div>
      </Card>
      {r.hasNextPage && (
        <Button variant="default" loading={r.isFetchingNextPage} onClick={() => void r.fetchNextPage()}>
          Charger les {PAGE_AUDIT} entrées plus anciennes
        </Button>
      )}
    </Stack>
  );
}

/* ---------------------------------------------------------------- Instantanés de l'état de suivi (versions de l'état legacy) */
interface VersionRow {
  version: number;
  updated_at: string;
  updated_by: string;
  note: string;
  bytes: number;
  items: number;
  import_batch_id: number | null;
}
/** Instantanés complets de l'état de suivi, enregistrés par l'application (API /api/admin/versions, inchangée). Rangés dans
    la carte « Sauvegardes et restauration » (décision du RSSI du 19/11/2026) ; Télécharger et Restaurer sont inchangés. */
export function InstantanesEtat() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['admin', 'versions'], queryFn: () => get<VersionRow[]>('/api/admin/versions') });
  return (
    <Card withBorder>
      <Stack>
        <Title order={2} size="h4">
          Instantanés de l’état de suivi
        </Title>
        <Text size="sm" c="dimmed">
          Instantanés complets de l’état de suivi, enregistrés par l’application. Une restauration crée une nouvelle
          version.
        </Text>
        <ErrorAlert error={q.error} />
        <div className="table-wrap" role="region" aria-label="Instantanés de l’état de suivi" tabIndex={0}>
          <Table>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Version</Table.Th>
                <Table.Th>Date</Table.Th>
                <Table.Th>Par</Table.Th>
                <Table.Th>Note</Table.Th>
                <Table.Th>Contenu</Table.Th>
                <Table.Th />
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {(q.data ?? []).map((v) => (
                <Table.Tr key={v.version}>
                  <Table.Td>v{v.version}</Table.Td>
                  <Table.Td className="nowrap">{fmtDate(v.updated_at)}</Table.Td>
                  <Table.Td>{v.updated_by}</Table.Td>
                  <Table.Td>{v.note}</Table.Td>
                  <Table.Td className="nowrap">{pluriel(Number(v.items), 'mesure')}</Table.Td>
                  <Table.Td>
                    <Group gap="2xs" wrap="nowrap">
                      <Button
                        size="compact-sm"
                        variant="default"
                        onClick={() => download(`/api/admin/versions/${v.version}`)}
                      >
                        Télécharger
                      </Button>
                      <ConfirmButton
                        size="compact-sm"
                        variant="light"
                        color="orange"
                        message={`Restaurer la version ${v.version} ? L’état actuel restera disponible dans l’historique.`}
                        onConfirm={() =>
                          api('POST', `/api/admin/versions/${v.version}/restore`)
                            .then(() => notifications.show({ color: 'teal', message: 'Version restaurée.' }))
                            .then(() => qc.invalidateQueries({ queryKey: ['admin', 'versions'] }))
                            .catch((e) => notifications.show({ color: 'red', message: errorMessage(e) }))
                        }
                      >
                        Restaurer
                      </ConfirmButton>
                    </Group>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </div>
      </Stack>
    </Card>
  );
}

/* ---------------------------------------------------------------- Système */

const RESULTATS: Record<string, [Etat, string]> = {
  reussie: ['succes', 'Réussie'],
  'retour-arriere': ['attention', 'Retour arrière'],
  echec: ['erreur', 'Échec'],
  abandon: ['neutre', 'Abandonnée'],
};

/** Rapports d’exploitation historiques ; les commandes intégrées sont dans UpdatesPanel. */
export function Exploitation() {
  const q = useQuery({ queryKey: ['admin', 'systeme'], queryFn: () => get<SystemeOut>('/api/admin/systeme') });
  const s = q.data;
  if (!s) return <ErrorAlert error={q.error} />;
  const disque = s.donnees.disque;
  const libre = disque ? disque.libreOctets / disque.totalOctets : null;
  const sv = s.sauvegarde;
  return (
    <Stack>
      <BackupsPanel />
      <PolitiqueSauvegardesPanel />
      <UpdatesPanel />
      <OperationsPanel />
      {sv.enRetard && (
        <Alert color="red" title="Sauvegarde en retard">
          {sv.derniereReussie
            ? `Dernière sauvegarde réussie il y a ${Math.round(sv.ageHeures ?? 0)} h (plus de 48 h).`
            : 'Aucune sauvegarde réussie n’est connue sur ce serveur.'}{' '}
          Vérifier la tâche planifiée (guide d’installation, étape 11.3) et le fichier /var/log/suivi-backup.log.
        </Alert>
      )}
      <div className="grille-cartes">
        <Card withBorder>
          <Title order={2} size="h4" mb="xs">
            Version
          </Title>
          <Text className="chiffre-cle__valeur chiffres">{s.version}</Text>
          <Text size="sm" c="dimmed">
            {s.versionDisponible
              ? `Dernière version publiée : ${s.versionDisponible.derniere} (vérifiée le ${fmtDate(s.versionDisponible.verifieeLe)})`
              : 'Recherche de nouvelle version non planifiée (scripts/verifier-version.sh).'}
          </Text>
          <Text size="sm" c="dimmed">
            Dernière migration : {s.migrations[0]?.name ?? '—'}
          </Text>
        </Card>
        <Card withBorder>
          <Title order={2} size="h4" mb="xs">
            Dernière sauvegarde
          </Title>
          {sv.derniereReussie ? (
            <Stack gap="2xs">
              <Group gap="xs">
                <StatusChip etat={sv.enRetard ? 'erreur' : 'succes'}>{sv.enRetard ? 'En retard' : 'À jour'}</StatusChip>
                <Text size="sm">{fmtDate(sv.derniereReussie.date)}</Text>
              </Group>
              <Text size="sm" c="dimmed" className="mono">
                {sv.derniereReussie.fichier}
              </Text>
              <Text size="sm" c="dimmed">
                {sv.derniereReussie.tailleOctets != null ? fmtOctets(sv.derniereReussie.tailleOctets) : ''}
                {sv.derniereReussie.chiffree ? ' · chiffrée' : ' · NON chiffrée'}
              </Text>
            </Stack>
          ) : (
            <StatusChip etat="erreur">Aucune</StatusChip>
          )}
          {sv.derniere && sv.derniere.resultat !== 'reussie' && (
            <Text size="sm" c="red" mt="xs">
              Dernière tentative en échec le {fmtDate(sv.derniere.date)}.
            </Text>
          )}
        </Card>
        <Card withBorder>
          <Title order={2} size="h4" mb="xs">
            Données du serveur
          </Title>
          <Text size="sm" className="mono">
            {s.donnees.chemin || '(emplacement non communiqué)'}
          </Text>
          {!disque && (
            <Group gap="xs" mt="xs">
              <StatusChip etat="neutre">Non disponible</StatusChip>
              <Text size="sm">Le serveur ne communique pas l’espace disque de ce dossier.</Text>
            </Group>
          )}
          {disque && libre != null && (
            <Stack gap="2xs" mt="xs">
              <Group gap="xs">
                <StatusChip etat={libre < 0.1 ? 'erreur' : libre < 0.2 ? 'attention' : 'succes'}>
                  {pourcentage(libre * 100)} libres
                </StatusChip>
                <Text size="sm">
                  {fmtOctets(disque.libreOctets)} sur {fmtOctets(disque.totalOctets)}
                </Text>
              </Group>
            </Stack>
          )}
        </Card>
      </div>
      <Card withBorder>
        <Title order={2} size="h4" mb="xs">
          Historique des mises à jour
        </Title>
        {s.misesAJour.length ? (
          <div className="table-wrap" role="region" aria-label="Historique des mises à jour" tabIndex={0}>
            <Table>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Date</Table.Th>
                  <Table.Th>Versions</Table.Th>
                  <Table.Th>Résultat</Table.Th>
                  <Table.Th>Migrations</Table.Th>
                  <Table.Th>Durée</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {s.misesAJour.map((m) => {
                  const [etat, libelle] = RESULTATS[m.resultat] ?? (['neutre', m.resultat] as [Etat, string]);
                  return (
                    <Table.Tr key={m.fichier}>
                      <Table.Td className="nowrap">{fmtDate(m.date) || m.fichier}</Table.Td>
                      <Table.Td className="nowrap">
                        {m.depuis || '?'} → {m.vers || '?'}
                      </Table.Td>
                      <Table.Td>
                        <StatusChip etat={etat}>{libelle}</StatusChip>
                        {m.message && (
                          <Text size="xs" c="dimmed">
                            {m.message}
                          </Text>
                        )}
                      </Table.Td>
                      <Table.Td>{m.migrations.join(', ') || '—'}</Table.Td>
                      <Table.Td className="nowrap chiffres">
                        {m.dureeSecondes != null ? `${Math.round(m.dureeSecondes)} s` : ''}
                      </Table.Td>
                    </Table.Tr>
                  );
                })}
              </Table.Tbody>
            </Table>
          </div>
        ) : (
          <Text size="sm" c="dimmed">
            Aucune mise à jour enregistrée sur ce serveur (scripts/mettre-a-jour.sh).
          </Text>
        )}
      </Card>
    </Stack>
  );
}

export function System() {
  return (
    <Stack>
      <Exploitation />
      <ModulesPanel />
      <DetailsTechniques />
    </Stack>
  );
}

/** Détails techniques du serveur (lecture seule), repris par l'écran Système et par la carte du même nom. `titreVisible`
    faux : le titre n'est pas répété dans la fenêtre de la carte, qui porte déjà le même titre. */
export function DetailsTechniques({ titreVisible = true }: { titreVisible?: boolean }) {
  const q = useQuery({ queryKey: ['admin', 'info'], queryFn: () => get<Record<string, unknown>>('/api/admin/info') });
  const d = q.data;
  const rows: [string, unknown][] = d
    ? [
        ['Version de l’application', d.app],
        ['Node.js', d.node],
        ['PostgreSQL', d.postgres],
        ['Taille de la base', d.dbSize],
        ['Volume des pièces (documents, versions comprises)', fmtOctets(Number(d.documentsBytes ?? 0))],
        ...repartitionLignes(d.repartition),
        ['Relevé du', d.measuredAt ? fmtDate(String(d.measuredAt)) : 'Non disponible'],
        ['Migrations appliquées', (d.migrations as string[]).join(', ')],
        ['Temps réel', d.realtime],
        ['Antivirus (ClamAV)', d.clamav ?? 'Non disponible'],
        ['Version de ClamAV', d.clamavVersion ?? 'Non disponible'],
        ['Double authentification', d.mfaRequired ? 'obligatoire' : 'facultative'],
        ['Identifiant de la clé maître', d.keyId],
        ['Modules repris de l’ancienne interface', (d.legacyTakenOver as string[]).join(', ') || 'aucun (phase 0)'],
        ['Volumétrie', JSON.stringify(d.counts)],
      ]
    : [];
  return (
    <Card withBorder>
      {titreVisible && (
        <Title order={2} size="h4" mb="xs">
          Détails techniques
        </Title>
      )}
      <ErrorAlert error={q.error} />
      <div className="table-wrap" role="region" aria-label="Détails techniques" tabIndex={0}>
        <Table>
          <Table.Tbody>
            {rows.map(([k, v]) => (
              <Table.Tr key={k}>
                <Table.Th>{k}</Table.Th>
                <Table.Td className="mono">{String(v ?? '')}</Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </div>
      <Text size="sm" c="dimmed" mt="sm">
        Chiffres lus au moment de l’affichage, depuis le serveur et la base ; une valeur que le serveur ne mesure pas
        s’affiche « Non disponible ». L’utilisation du processeur et de la mémoire n’est pas relevée.
      </Text>
      <Text size="sm" c="dimmed" mt="sm">
        Documentation de l’API : <a href="/api/openapi.json">/api/openapi.json</a>
      </Text>
    </Card>
  );
}
