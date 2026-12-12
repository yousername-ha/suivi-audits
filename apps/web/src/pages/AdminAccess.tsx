/* Administration des droits : utilisateurs, groupes, rôles (matrice modules × actions), droits effectifs,
   export de la revue des accès. L'affichage suit les droits de la session ; le serveur reste seul juge. */
import {
  Alert,
  Badge,
  Button,
  Card,
  Checkbox,
  Group,
  Modal,
  MultiSelect,
  Select,
  Stack,
  Table,
  Text,
  Textarea,
  TextInput,
  Tooltip,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  ACTION_LABELS,
  ACTIONS,
  AUDITOR_MODULES,
  libellePermission,
  MODULE_LABELS,
  MODULES,
  PERMISSION_RESERVEE_LIBELLES,
  PERMISSIONS_RESERVEES,
  type ConnexionUniqueOut,
  type EffectiveRightsOut,
  type GroupOut,
  type ModeConnexion,
  type Module,
  type Permission,
  type RoleAssignment,
  type RoleOut,
  type UserOut,
  pluriel,
} from '@suivi/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api, ApiError, download, errorMessage, get } from '../api';
import { ConfirmButton, ErrorAlert, fmtDate, SecretModal } from '../components/common';
import { BoiteOutils } from '../components/BarreOutils';
import { useColonnes, type Colonne } from '../components/Colonnes';
import { ContactCriseCompteEditeur } from '../components/ContactCriseCompte';
import { FacteursCompte } from '../components/FacteursCompte';
import { PiedFenetre } from '../components/PiedFenetre';
import { EditeurReglages } from '../notifications/Reglages';
import { useCan, useMe } from '../session';
import { champsConnexion } from '../connexion-unique';
import { ficheCliquable } from '../fiche-cliquable';
import { etatSecondFacteur } from '../second-facteur';
import { DataTable, StatusChip } from '@suivi/ui';

const useRoles = () => useQuery({ queryKey: ['admin', 'roles'], queryFn: () => get<RoleOut[]>('/api/admin/roles') });
const useGroups = () =>
  useQuery({ queryKey: ['admin', 'groups'], queryFn: () => get<GroupOut[]>('/api/admin/groups') });
const useUsers = () => useQuery({ queryKey: ['admin', 'users'], queryFn: () => get<UserOut[]>('/api/admin/users') });
/** Fournisseurs de la connexion unique (ADR 0114), pour le choix du mode de connexion d'un compte. */
const useFournisseursSso = () =>
  useQuery({ queryKey: ['admin', 'sso'], queryFn: () => get<ConnexionUniqueOut>('/api/admin/sso') });
const SCOPED = 'auditeur_externe';
const moduleOptions = (mods: readonly Module[]) => mods.map((m) => ({ value: m, label: MODULE_LABELS[m] }));
const isExpired = (d: string | null) => !!d && new Date(d) <= new Date();

function useAct() {
  const qc = useQueryClient();
  return async (fn: () => Promise<unknown>, msg?: string) => {
    try {
      await fn();
      if (msg) notifications.show({ color: 'teal', message: msg });
      await qc.invalidateQueries({ queryKey: ['admin'] });
      return true;
    } catch (e) {
      notifications.show({ color: 'red', message: errorMessage(e) });
      return false;
    }
  };
}

/* ================================================================ Utilisateurs */
interface UserForm {
  username: string;
  displayName: string;
  email: string;
  roles: string[];
  auditorModules: string[];
  groups: string[];
  expiresAt: string;
  disabled: boolean;
  /** Connexion unique (ADR 0114) : mode, fournisseur et identifiant attendu du fournisseur. */
  modeConnexion: ModeConnexion;
  fournisseurId: string;
  identifiantExterne: string;
}

const COLONNES_COMPTES: Colonne[] = [
  { cle: 'compte', libelle: 'Compte', priorite: 1, fixe: true },
  { cle: 'roles', libelle: 'Rôles', priorite: 1 },
  { cle: 'groupes', libelle: 'Groupes', priorite: 2 },
  { cle: 'etat', libelle: 'État', priorite: 1 },
  { cle: 'connexion', libelle: 'Dernière connexion', priorite: 3 },
  { cle: 'actions', libelle: 'Actions', priorite: 1, fixe: true },
];

export function UsersPanel() {
  const { cls, selecteur } = useColonnes('comptes', COLONNES_COMPTES);
  const me = useMe();
  const can = useCan();
  const q = useUsers();
  const act = useAct();
  const [secret, setSecret] = useState<{ title: string; value: string } | null>(null);
  const [form, setForm] = useState<{ user: UserOut | null } | null>(null);
  const [rightsOf, setRightsOf] = useState<UserOut | null>(null);
  const [notifsOf, setNotifsOf] = useState<UserOut | null>(null);
  const [facteursOf, setFacteursOf] = useState<UserOut | null>(null);
  const admin = can('administration', 'administrer');

  return (
    <Stack>
      {/* Commandes annexes (colonnes, revue des accès) après le titre ; création du compte au bout de la barre (décision
          du RSSI du 08/12/2026, « Au bout de la barre »). */}
      <BoiteOutils
        label="Outils des comptes"
        ajout={admin && <Button onClick={() => setForm({ user: null })}>Créer un compte</Button>}
      >
        {selecteur}
        {can('administration', 'exporter') && (
          <Group gap="xs">
            <Text size="sm" c="dimmed">
              Revue des accès (ISO 27001 A.5.18) :
            </Text>
            <Button variant="light" size="sm" onClick={() => download('/api/admin/access-review?format=xlsx')}>
              Excel
            </Button>
            <Button variant="light" size="sm" onClick={() => download('/api/admin/access-review?format=csv')}>
              CSV
            </Button>
          </Group>
        )}
      </BoiteOutils>
      <ErrorAlert error={q.error} />
      <DataTable label="Comptes">
        {/* Classe sans effet hors du style « Verre » (verre.css : nom du compte sur une ligne). */}
        <Table className="table-comptes">
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Compte</Table.Th>
              <Table.Th className={cls('roles')}>Rôles</Table.Th>
              <Table.Th className={cls('groupes')}>Groupes</Table.Th>
              <Table.Th className={cls('etat')}>État</Table.Th>
              <Table.Th className={cls('connexion')}>Dernière connexion</Table.Th>
              <Table.Th>Actions</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {(q.data ?? []).map((u) => {
              const locked = !!(u.locked_until && new Date(u.locked_until) > new Date());
              return (
                <Table.Tr
                  key={u.id}
                  {...ficheCliquable(() => setRightsOf(u), `Afficher les droits de ${u.display_name || u.username}`)}
                >
                  <Table.Td>
                    <Text className="texte-titre">{u.display_name}</Text>
                    <Text size="xs" c="dimmed">
                      {u.username} {u.email && `· ${u.email}`}
                    </Text>
                  </Table.Td>
                  <Table.Td className={cls('roles')}>
                    <Group gap="2xs">
                      {u.roles.map((r) => (
                        <Badge key={r.id} variant="light">
                          {r.name}
                          {r.modules ? ` (${r.modules.length} module${r.modules.length > 1 ? 's' : ''})` : ''}
                        </Badge>
                      ))}
                      {!u.roles.length && (
                        <Text size="xs" c="dimmed">
                          aucun rôle direct
                        </Text>
                      )}
                    </Group>
                  </Table.Td>
                  <Table.Td className={cls('groupes')}>
                    <Group gap="2xs">
                      {u.groups.map((g) => (
                        <Badge key={g.id} variant="outline">
                          {g.name}
                        </Badge>
                      ))}
                    </Group>
                  </Table.Td>
                  <Table.Td className={cls('etat')}>
                    {/* Critique Verre, constat F40 (11/12/2026) : états en puces d'état (StatusChip), comme partout. */}
                    <Group gap="2xs">
                      {u.disabled && <StatusChip etat="neutre">désactivé</StatusChip>}
                      {u.expires_at && (
                        <StatusChip etat={isExpired(u.expires_at) ? 'erreur' : 'info'}>
                          {isExpired(u.expires_at) ? 'expiré' : 'expire le'} {u.expires_at.slice(0, 10)}
                        </StatusChip>
                      )}
                      {locked && <StatusChip etat="erreur">verrouillé</StatusChip>}
                      {u.mode_connexion === 'sso' && <StatusChip etat="info">connexion unique</StatusChip>}
                      {/* Critique Verre, constat F74 (11/12/2026) : même libellé que Mon compte (second-facteur.ts). */}
                      {u.mode_connexion !== 'sso' && !u.totp_enabled && (
                        <StatusChip etat="attention">{etatSecondFacteur({ totp: false }).libelle}</StatusChip>
                      )}
                      {u.mode_connexion !== 'sso' && u.must_change_password && (
                        <StatusChip etat="attention">mot de passe temporaire</StatusChip>
                      )}
                      {u.sessions > 0 && <Badge variant="light">{pluriel(u.sessions, 'session')}</Badge>}
                    </Group>
                  </Table.Td>
                  <Table.Td className={`${cls('connexion') ?? ''} nowrap`}>{fmtDate(u.last_login_at)}</Table.Td>
                  <Table.Td>
                    <Group gap="2xs" wrap="nowrap">
                      <Button size="compact-sm" variant="default" onClick={() => setRightsOf(u)}>
                        Droits effectifs
                      </Button>
                      <Button size="compact-sm" variant="default" onClick={() => setNotifsOf(u)}>
                        Notifications
                      </Button>
                      <Button size="compact-sm" variant="default" onClick={() => setFacteursOf(u)}>
                        Facteurs
                      </Button>
                      {admin && (
                        <>
                          <Button size="compact-sm" variant="default" onClick={() => setForm({ user: u })}>
                            Modifier
                          </Button>
                          {/* Compte « connexion unique » : ni mot de passe ni TOTP locaux (ADR 0114). */}
                          {u.mode_connexion !== 'sso' && (
                            <>
                              <ConfirmButton
                                size="compact-sm"
                                variant="light"
                                color="orange"
                                message={`Générer un mot de passe temporaire pour ${u.username} ? Ses sessions seront fermées.`}
                                onConfirm={() =>
                                  act(async () => {
                                    const r = await api<{ temporaryPassword: string }>(
                                      'POST',
                                      `/api/admin/users/${u.id}/reset-password`,
                                    );
                                    setSecret({
                                      title: `Mot de passe temporaire de ${u.username}`,
                                      value: r.temporaryPassword,
                                    });
                                  })
                                }
                              >
                                Mot de passe
                              </ConfirmButton>
                              <ConfirmButton
                                size="compact-sm"
                                variant="light"
                                color="orange"
                                message={`Réinitialiser la double authentification de ${u.username} (téléphone perdu) ? Il devra la reconfigurer.`}
                                onConfirm={() =>
                                  act(
                                    () => api('POST', `/api/admin/users/${u.id}/reset-mfa`),
                                    'Double authentification réinitialisée.',
                                  )
                                }
                              >
                                Double authentification
                              </ConfirmButton>
                            </>
                          )}
                          {locked && (
                            <Button
                              size="compact-sm"
                              variant="light"
                              onClick={() =>
                                act(
                                  () =>
                                    api('PATCH', `/api/admin/users/${u.id}`, {
                                      body: { unlock: true },
                                      ifMatch: u.version,
                                    }),
                                  'Compte déverrouillé.',
                                )
                              }
                            >
                              Déverrouiller
                            </Button>
                          )}
                        </>
                      )}
                      {can('administration', 'supprimer') && u.id !== me.user?.id && (
                        <ConfirmButton
                          size="compact-sm"
                          variant="light"
                          message={`Supprimer définitivement le compte ${u.username} ?`}
                          onConfirm={() => act(() => api('DELETE', `/api/admin/users/${u.id}`), 'Compte supprimé.')}
                        >
                          Supprimer
                        </ConfirmButton>
                      )}
                    </Group>
                  </Table.Td>
                </Table.Tr>
              );
            })}
          </Table.Tbody>
        </Table>
      </DataTable>

      <Modal
        opened={!!form}
        onClose={() => setForm(null)}
        // Titre d'une création identique au bouton qui l'ouvre (critique Verre, constat F47, 11/12/2026).
        title={form?.user ? `Modifier ${form.user.username}` : 'Créer un compte'}
        size="lg"
        centered
      >
        {form && (
          <UserEditor
            user={form.user}
            self={form.user?.id === me.user?.id}
            onCreated={(username, pw) =>
              pw
                ? setSecret({ title: `Compte ${username} créé`, value: pw })
                : notifications.show({
                    color: 'teal',
                    message: `Compte ${username} créé : il se connecte par la connexion unique, sans mot de passe.`,
                  })
            }
            onDone={() => setForm(null)}
          />
        )}
      </Modal>
      <Modal
        opened={!!rightsOf}
        onClose={() => setRightsOf(null)}
        title={`Droits effectifs de ${rightsOf?.username ?? ''}`}
        size="xl"
        centered
      >
        {rightsOf && <EffectiveRights userId={rightsOf.id} />}
      </Modal>
      <Modal
        opened={!!notifsOf}
        onClose={() => setNotifsOf(null)}
        title={`Notifications de ${notifsOf?.username ?? ''}`}
        size="xl"
        centered
      >
        {notifsOf && (
          <EditeurReglages
            url={`/api/admin/notifications/reglages/utilisateur/${notifsOf.id}`}
            ecriture={admin}
            sujet="son"
            etiquette={`Réglages de notification de ${notifsOf.username}`}
            introduction="Un réglage explicite ici l’emporte sur les groupes et les rôles du compte ; « Non défini » laisse l’héritage jouer. La personne peut aussi modifier ces réglages dans Mon compte."
          />
        )}
      </Modal>
      <Modal
        opened={!!facteursOf}
        onClose={() => setFacteursOf(null)}
        title={`Facteurs d’authentification de ${facteursOf?.username ?? ''}`}
        size="xl"
        centered
        lockScroll={false}
      >
        {facteursOf && <FacteursCompte userId={facteursOf.id} username={facteursOf.username} ecriture={admin} />}
      </Modal>
      <SecretModal
        title={secret?.title ?? ''}
        intro="Mot de passe temporaire (affiché une seule fois) :"
        secret={secret?.value ?? null}
        onClose={() => setSecret(null)}
      />
    </Stack>
  );
}

function UserEditor({
  user,
  self,
  onCreated,
  onDone,
}: {
  user: UserOut | null;
  self: boolean;
  onCreated: (username: string, pw: string | null) => void;
  onDone: () => void;
}) {
  const roles = useRoles();
  const groups = useGroups();
  const sso = useFournisseursSso();
  const fournisseurs = sso.data?.fournisseurs ?? [];
  const act = useAct();
  const scoped = user?.roles.find((r) => r.id === SCOPED);
  const [f, setF] = useState<UserForm>({
    username: user?.username ?? '',
    displayName: user?.display_name ?? '',
    email: user?.email ?? '',
    roles: user ? user.roles.map((r) => r.id) : ['lecteur'],
    auditorModules: scoped?.modules ?? [],
    groups: user ? user.groups.map((g) => g.id) : [],
    expiresAt: user?.expires_at?.slice(0, 10) ?? '',
    disabled: user?.disabled ?? false,
    modeConnexion: user?.mode_connexion ?? 'local',
    fournisseurId: user?.sso_fournisseur_id ?? '',
    identifiantExterne: user?.sso_identifiant ?? '',
  });
  const [err, setErr] = useState<string | null>(null);
  const auditor = f.roles.includes(SCOPED);
  const assignments: RoleAssignment[] = f.roles.map((id) =>
    id === SCOPED ? { roleId: id, modules: f.auditorModules as Module[] } : { roleId: id },
  );

  const connexion = champsConnexion(f, user);
  const save = async () => {
    setErr(null);
    try {
      if (!user) {
        const r = await api<{ temporaryPassword: string | null }>('POST', '/api/admin/users', {
          body: {
            username: f.username,
            displayName: f.displayName,
            email: f.email,
            roles: assignments,
            groups: f.groups,
            expiresAt: f.expiresAt || null,
            ...connexion,
          },
        });
        onCreated(f.username, r.temporaryPassword);
      } else {
        await api('PATCH', `/api/admin/users/${user.id}`, {
          body: {
            displayName: f.displayName,
            email: f.email,
            ...(self
              ? {}
              : {
                  roles: assignments,
                  groups: f.groups,
                  expiresAt: f.expiresAt || null,
                  disabled: f.disabled,
                  ...connexion,
                }),
          },
          ifMatch: user.version,
        });
        notifications.show({
          color: 'teal',
          message: 'Compte modifié. Ses sessions ont été fermées si ses droits ont changé.',
        });
      }
      await act(async () => {});
      onDone();
    } catch (e) {
      setErr(
        e instanceof ApiError && e.status === 412
          ? `${e.message} Fermez cette fenêtre pour recharger.`
          : errorMessage(e),
      );
    }
  };

  return (
    <Stack>
      {err && (
        <Alert color="red" role="alert">
          {err}
        </Alert>
      )}
      {!user && (
        <TextInput
          label="Identifiant"
          required
          value={f.username}
          onChange={(e) => setF({ ...f, username: e.currentTarget.value })}
        />
      )}
      <TextInput
        label="Nom affiché"
        value={f.displayName}
        onChange={(e) => setF({ ...f, displayName: e.currentTarget.value })}
      />
      <TextInput
        label="Adresse e-mail"
        type="email"
        value={f.email}
        onChange={(e) => setF({ ...f, email: e.currentTarget.value })}
      />
      {self && (
        <Alert color="gray">Vous ne pouvez pas modifier vos propres droits : demandez à un autre administrateur.</Alert>
      )}
      <MultiSelect
        label="Rôles"
        description="Droits effectifs = rôles directs + rôles des groupes."
        data={(roles.data ?? []).map((r) => ({ value: r.id, label: r.name }))}
        value={f.roles}
        onChange={(v) => setF({ ...f, roles: v })}
        disabled={self}
        searchable
      />
      {auditor && (
        <MultiSelect
          label="Modules ouverts à l’auditeur externe (lecture seule)"
          required
          data={moduleOptions(AUDITOR_MODULES)}
          value={f.auditorModules}
          onChange={(v) => setF({ ...f, auditorModules: v })}
          disabled={self}
        />
      )}
      <MultiSelect
        label="Groupes"
        data={(groups.data ?? []).map((g) => ({ value: g.id, label: g.name }))}
        value={f.groups}
        onChange={(v) => setF({ ...f, groups: v })}
        disabled={self}
        searchable
      />
      <TextInput
        label="Date d’expiration du compte"
        description={
          auditor
            ? 'Obligatoire pour un auditeur externe. Le compte est désactivé automatiquement à cette date.'
            : 'Facultative. Le compte est désactivé automatiquement à cette date.'
        }
        type="date"
        required={auditor}
        value={f.expiresAt}
        onChange={(e) => setF({ ...f, expiresAt: e.currentTarget.value })}
        disabled={self}
      />
      {(fournisseurs.length > 0 || f.modeConnexion === 'sso') && (
        <>
          <Select
            label="Connexion"
            description="Connexion unique : le compte se connecte seulement par son fournisseur d’identité, qui prouve la double authentification ; ni mot de passe ni application d’authentification locale. Les droits restent ceux attribués ici."
            data={[
              { value: 'local', label: 'Connexion locale (mot de passe et double authentification)' },
              { value: 'sso', label: 'Connexion unique (SAML)' },
            ]}
            value={f.modeConnexion}
            onChange={(v) => setF({ ...f, modeConnexion: v === 'sso' ? 'sso' : 'local' })}
            allowDeselect={false}
            disabled={self}
          />
          {f.modeConnexion === 'sso' && (
            <>
              <Select
                label="Fournisseur d’identité"
                required
                data={fournisseurs.map((x) => ({ value: x.id, label: x.libelle }))}
                value={f.fournisseurId || null}
                onChange={(v) => setF({ ...f, fournisseurId: v ?? '' })}
                allowDeselect={false}
                disabled={self}
              />
              <TextInput
                label="Identifiant attendu du fournisseur"
                description="Valeur reçue dans l’assertion (NameID ou attribut réglé pour ce fournisseur), par exemple l’adresse de connexion de la personne. Sans distinction de casse."
                required
                value={f.identifiantExterne}
                onChange={(e) => setF({ ...f, identifiantExterne: e.currentTarget.value })}
                disabled={self}
              />
              {user && user.mode_connexion !== 'sso' && (
                <Alert color="orange">
                  Passer ce compte en connexion unique efface son mot de passe et sa double authentification locaux
                  (application d’authentification, clés de sécurité, codes de récupération) et ferme ses sessions.
                </Alert>
              )}
            </>
          )}
          {user && user.mode_connexion === 'sso' && f.modeConnexion === 'local' && (
            <Alert color="orange">
              Revenu en connexion locale, le compte n’a pas de mot de passe : générez ensuite un mot de passe
              temporaire.
            </Alert>
          )}
        </>
      )}
      {user && (
        <Select
          label="État"
          data={[
            { value: 'active', label: 'Actif' },
            { value: 'disabled', label: 'Désactivé' },
          ]}
          value={f.disabled ? 'disabled' : 'active'}
          onChange={(v) => setF({ ...f, disabled: v === 'disabled' })}
          allowDeselect={false}
          disabled={self}
        />
      )}
      {/* Contact de crise (ADR 0107) : enregistré à part, par sa propre route, sans toucher au compte. */}
      {user && <ContactCriseCompteEditeur userId={user.id} />}
      {/* Pied commun des fenêtres (F47, F107) : [Annuler] [Enregistrer], bouton principal plein. */}
      <PiedFenetre
        onAnnuler={onDone}
        onEnregistrer={() => void save()}
        raisonDesactive={!user && !f.username.trim() && 'Saisissez l’identifiant du compte pour l’enregistrer.'}
      />
    </Stack>
  );
}

/* ---------------------------------------------------------------- Droits effectifs */
function EffectiveRights({ userId }: { userId: string }) {
  const q = useQuery({
    queryKey: ['admin', 'rights', userId],
    queryFn: () => get<EffectiveRightsOut>(`/api/admin/users/${userId}/rights`),
  });
  const by = new Map((q.data?.permissions ?? []).map((p) => [p.permission, p.origins]));
  const origin = (o: EffectiveRightsOut['permissions'][number]['origins'][number]) =>
    o.via.kind === 'group' ? `${o.roleName} (groupe ${o.via.groupName})` : `${o.roleName} (direct)`;
  return (
    <Stack>
      <ErrorAlert error={q.error} />
      <Text size="sm" c="dimmed">
        Survolez une case pour voir l’origine du droit : rôle attribué directement, ou rôle porté par un groupe.
      </Text>
      <RightsMatrix
        cell={(p) => {
          const o = by.get(p);
          return o ? (
            <Tooltip label={o.map(origin).join(' · ')} multiline w="var(--suivi-champ-m)">
              <Badge color={o.some((x) => x.via.kind === 'direct') ? 'suivi' : 'violet'} variant="light">
                {o.some((x) => x.via.kind === 'direct') ? 'direct' : 'groupe'}
              </Badge>
            </Tooltip>
          ) : (
            <Text size="xs" c="dimmed" aria-label="non accordé">
              —
            </Text>
          );
        }}
      />
      {q.data && (
        <Table>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Droit</Table.Th>
              <Table.Th>Origine</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {q.data.permissions.map((p) => {
              return (
                <Table.Tr key={p.permission}>
                  <Table.Td>{libellePermission(p.permission)}</Table.Td>
                  <Table.Td>{p.origins.map(origin).join(' · ')}</Table.Td>
                </Table.Tr>
              );
            })}
          </Table.Tbody>
        </Table>
      )}
    </Stack>
  );
}

/** Matrice modules × actions (lecture ou édition). */
function RightsMatrix({ cell }: { cell: (p: Permission) => React.ReactNode }) {
  return (
    <div className="table-wrap" role="region" aria-label="Droits par module" tabIndex={0}>
      <Table className="matrix" withColumnBorders>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Module</Table.Th>
            {ACTIONS.map((a) => (
              <Table.Th key={a} className="center">
                {ACTION_LABELS[a]}
              </Table.Th>
            ))}
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {MODULES.map((m) => (
            <Table.Tr key={m}>
              <Table.Th scope="row">{MODULE_LABELS[m]}</Table.Th>
              {ACTIONS.map((a) => (
                <Table.Td key={a} className="center">
                  {cell(`${m}:${a}`)}
                </Table.Td>
              ))}
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
      {/* Droits réservés (ADR 0110 ; addendum de l’ADR 0092) : hors de la matrice, chacun rattaché à son module. */}
      <Table className="matrix" withColumnBorders aria-label="Droits réservés">
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Droit réservé</Table.Th>
            <Table.Th className="center">Accordé</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {PERMISSIONS_RESERVEES.map((p) => (
            <Table.Tr key={p}>
              <Table.Th scope="row">
                {MODULE_LABELS[p.split(':')[0] as Module]} : {PERMISSION_RESERVEE_LIBELLES[p]}
              </Table.Th>
              <Table.Td className="center">{cell(p)}</Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </div>
  );
}

/* ================================================================ Groupes */
export function GroupsPanel() {
  const can = useCan();
  const q = useGroups();
  const act = useAct();
  const [edit, setEdit] = useState<{ group: GroupOut | null } | null>(null);
  const admin = can('administration', 'administrer');
  return (
    <Stack>
      {/* Création au bout de la barre de la liste (décision du RSSI du 08/12/2026, « Au bout de la barre »). */}
      {admin && (
        <BoiteOutils
          label="Outils des groupes"
          ajout={<Button onClick={() => setEdit({ group: null })}>Créer un groupe</Button>}
        />
      )}
      <ErrorAlert error={q.error} />
      <Card withBorder p={0}>
        <div className="table-wrap" role="region" aria-label="Groupes" tabIndex={0}>
          <Table>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Groupe</Table.Th>
                <Table.Th>Rôles</Table.Th>
                <Table.Th>Membres</Table.Th>
                <Table.Th>Actions</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {(q.data ?? []).map((g) => (
                <Table.Tr
                  key={g.id}
                  {...(admin ? ficheCliquable(() => setEdit({ group: g }), `Afficher ${g.name}`) : {})}
                >
                  <Table.Td>
                    <Text className="texte-titre">{g.name}</Text>
                    {g.description && (
                      <Text size="xs" c="dimmed">
                        {g.description}
                      </Text>
                    )}
                  </Table.Td>
                  <Table.Td>
                    <Group gap="2xs">
                      {g.roles.map((r) => (
                        <Badge key={r.id} variant="light">
                          {r.name}
                        </Badge>
                      ))}
                    </Group>
                  </Table.Td>
                  <Table.Td>
                    <Text size="sm">
                      {g.members.length ? g.members.map((m) => m.display_name || m.username).join(', ') : '—'}
                    </Text>
                  </Table.Td>
                  <Table.Td>
                    <Group gap="2xs" wrap="nowrap">
                      {admin && (
                        <Button size="compact-sm" variant="default" onClick={() => setEdit({ group: g })}>
                          Modifier
                        </Button>
                      )}
                      {can('administration', 'supprimer') && (
                        <ConfirmButton
                          size="compact-sm"
                          variant="light"
                          message={`Supprimer le groupe « ${g.name} » ? Ses membres perdent les rôles qu’il porte.`}
                          onConfirm={() => act(() => api('DELETE', `/api/admin/groups/${g.id}`), 'Groupe supprimé.')}
                        >
                          Supprimer
                        </ConfirmButton>
                      )}
                    </Group>
                  </Table.Td>
                </Table.Tr>
              ))}
              {q.data && !q.data.length && (
                <Table.Tr>
                  <Table.Td colSpan={4}>
                    <Text size="sm" c="dimmed">
                      Aucun groupe. Un groupe porte un ou plusieurs rôles, accordés à tous ses membres.
                    </Text>
                  </Table.Td>
                </Table.Tr>
              )}
            </Table.Tbody>
          </Table>
        </div>
      </Card>
      <Modal
        opened={!!edit}
        onClose={() => setEdit(null)}
        title={edit?.group ? `Modifier le groupe ${edit.group.name}` : 'Créer un groupe'}
        size="lg"
        centered
      >
        {edit && <GroupEditor group={edit.group} onDone={() => setEdit(null)} />}
      </Modal>
    </Stack>
  );
}

function GroupEditor({ group, onDone }: { group: GroupOut | null; onDone: () => void }) {
  const roles = useRoles();
  const users = useUsers();
  const act = useAct();
  const [f, setF] = useState({
    name: group?.name ?? '',
    description: group?.description ?? '',
    roles: group?.roles.map((r) => r.id) ?? [],
    members: group?.members.map((m) => m.id) ?? [],
  });
  const [err, setErr] = useState<string | null>(null);
  return (
    <Stack>
      {err && (
        <Alert color="red" role="alert">
          {err}
        </Alert>
      )}
      <TextInput label="Nom" required value={f.name} onChange={(e) => setF({ ...f, name: e.currentTarget.value })} />
      <Textarea
        label="Description"
        value={f.description}
        onChange={(e) => setF({ ...f, description: e.currentTarget.value })}
        autosize
        minRows={2}
      />
      <MultiSelect
        label="Rôles portés par le groupe"
        data={(roles.data ?? []).filter((r) => !r.scoped).map((r) => ({ value: r.id, label: r.name }))}
        value={f.roles}
        onChange={(v) => setF({ ...f, roles: v })}
        searchable
      />
      <MultiSelect
        label="Membres"
        data={(users.data ?? []).map((u) => ({ value: u.id, label: `${u.display_name} (${u.username})` }))}
        value={f.members}
        onChange={(v) => setF({ ...f, members: v })}
        searchable
      />
      <PiedFenetre
        onAnnuler={onDone}
        raisonDesactive={!f.name.trim() && 'Saisissez le nom du groupe pour l’enregistrer.'}
        onEnregistrer={async () => {
          setErr(null);
          try {
            if (group) await api('PATCH', `/api/admin/groups/${group.id}`, { body: f, ifMatch: group.version });
            else await api('POST', '/api/admin/groups', { body: f });
            await act(async () => {}, group ? 'Groupe modifié.' : 'Groupe créé.');
            onDone();
          } catch (e) {
            setErr(errorMessage(e));
          }
        }}
      />
    </Stack>
  );
}

/* ================================================================ Rôles */
export function RolesPanel() {
  const can = useCan();
  const q = useRoles();
  const act = useAct();
  const [matrix, setMatrix] = useState<RoleOut | null>(null);
  const [dup, setDup] = useState<RoleOut | null>(null);
  const admin = can('administration', 'administrer');
  return (
    <Stack>
      <Text size="sm" c="dimmed">
        Les rôles prédéfinis ne sont ni modifiables ni supprimables. Pour un besoin particulier, dupliquez un rôle puis
        adaptez sa matrice.
      </Text>
      <ErrorAlert error={q.error} />
      <Card withBorder p={0}>
        <div className="table-wrap" role="region" aria-label="Rôles" tabIndex={0}>
          <Table>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Rôle</Table.Th>
                <Table.Th>Type</Table.Th>
                <Table.Th>Attribué à</Table.Th>
                <Table.Th>Actions</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {(q.data ?? []).map((r) => (
                <Table.Tr key={r.id} {...ficheCliquable(() => setMatrix(r), `Afficher ${r.name}`)}>
                  <Table.Td>
                    <Text className="texte-titre">{r.name}</Text>
                    <Text size="xs" c="dimmed">
                      {r.description}
                    </Text>
                  </Table.Td>
                  <Table.Td className="nowrap">
                    <Badge variant={r.system ? 'filled' : 'light'} color={r.system ? 'suivi' : 'violet'}>
                      {r.system ? 'prédéfini' : 'personnalisé'}
                    </Badge>
                  </Table.Td>
                  <Table.Td className="nowrap">
                    {pluriel(r.users, 'compte')}, {pluriel(r.groups, 'groupe')}
                  </Table.Td>
                  <Table.Td>
                    <Group gap="2xs" wrap="nowrap">
                      <Button size="compact-sm" variant="default" onClick={() => setMatrix(r)}>
                        {r.system || !admin ? 'Voir la matrice' : 'Modifier la matrice'}
                      </Button>
                      {admin && !r.scoped && (
                        <Button size="compact-sm" variant="light" onClick={() => setDup(r)}>
                          Dupliquer
                        </Button>
                      )}
                      {!r.system && can('administration', 'supprimer') && (
                        <ConfirmButton
                          size="compact-sm"
                          variant="light"
                          message={`Supprimer le rôle « ${r.name} » ? Il est retiré de ${pluriel(r.users, 'compte')} et ${pluriel(r.groups, 'groupe')}.`}
                          onConfirm={() => act(() => api('DELETE', `/api/admin/roles/${r.id}`), 'Rôle supprimé.')}
                        >
                          Supprimer
                        </ConfirmButton>
                      )}
                    </Group>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </div>
      </Card>
      <Modal opened={!!matrix} onClose={() => setMatrix(null)} title={`Rôle ${matrix?.name ?? ''}`} size="xl" centered>
        {matrix && <RoleEditor role={matrix} readOnly={matrix.system || !admin} onDone={() => setMatrix(null)} />}
      </Modal>
      <Modal opened={!!dup} onClose={() => setDup(null)} title={`Dupliquer le rôle ${dup?.name ?? ''}`} centered>
        {dup && (
          <DuplicateRole
            from={dup}
            onDone={(created) => {
              setDup(null);
              if (created) setMatrix(created);
            }}
          />
        )}
      </Modal>
    </Stack>
  );
}

function DuplicateRole({ from, onDone }: { from: RoleOut; onDone: (r: RoleOut | null) => void }) {
  const act = useAct();
  const [name, setName] = useState(`${from.name} (copie)`);
  const [err, setErr] = useState<string | null>(null);
  return (
    <Stack>
      {err && (
        <Alert color="red" role="alert">
          {err}
        </Alert>
      )}
      <TextInput label="Nom du nouveau rôle" required value={name} onChange={(e) => setName(e.currentTarget.value)} />
      <Group justify="flex-end">
        <Button
          onClick={async () => {
            try {
              const r = await api<RoleOut>('POST', '/api/admin/roles', { body: { from: from.id, name } });
              await act(async () => {}, 'Rôle créé : adaptez maintenant sa matrice.');
              onDone(r);
            } catch (e) {
              setErr(errorMessage(e));
            }
          }}
        >
          Créer le rôle
        </Button>
      </Group>
    </Stack>
  );
}

function RoleEditor({ role, readOnly, onDone }: { role: RoleOut; readOnly: boolean; onDone: () => void }) {
  const act = useAct();
  const [perms, setPerms] = useState<Set<string>>(new Set(role.permissions));
  const [name, setName] = useState(role.name);
  const [description, setDescription] = useState(role.description);
  const [err, setErr] = useState<string | null>(null);
  const toggle = (p: Permission) => {
    const n = new Set(perms);
    if (n.has(p)) n.delete(p);
    else n.add(p);
    setPerms(n);
  };
  return (
    <Stack>
      {err && (
        <Alert color="red" role="alert">
          {err}
        </Alert>
      )}
      {role.scoped && (
        <Alert color="violet">
          Les modules réellement ouverts sont choisis à l’attribution, compte par compte, avec une date d’expiration
          obligatoire.
        </Alert>
      )}
      {!readOnly && (
        <>
          <TextInput label="Nom" value={name} onChange={(e) => setName(e.currentTarget.value)} />
          <Textarea label="Description" value={description} onChange={(e) => setDescription(e.currentTarget.value)} />
        </>
      )}
      <RightsMatrix
        cell={(p) => (
          <Checkbox
            checked={perms.has(p)}
            onChange={() => toggle(p)}
            disabled={readOnly}
            aria-label={libellePermission(p).replace(' — ', ' : ')}
            className="matrix-check"
          />
        )}
      />
      {!readOnly && (
        <Group justify="space-between">
          <Text size="xs" c="dimmed">
            L’enregistrement ferme les sessions des comptes qui détiennent ce rôle.
          </Text>
          <Button
            onClick={async () => {
              setErr(null);
              try {
                await api('PATCH', `/api/admin/roles/${role.id}`, {
                  body: { name, description, permissions: [...perms] },
                  ifMatch: role.version,
                });
                await act(async () => {}, 'Rôle enregistré.');
                onDone();
              } catch (e) {
                setErr(errorMessage(e));
              }
            }}
          >
            Enregistrer la matrice
          </Button>
        </Group>
      )}
    </Stack>
  );
}
