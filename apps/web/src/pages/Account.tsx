/* Mon compte : affichage (taille, densité, thème), mot de passe, double authentification, clés de sécurité (sécurité du compte),
   sessions ouvertes ; coordonnées de crise si la personne est contact de crise (ADR 0107). Compte « connexion unique »
   (ADR 0114) : ni mot de passe ni second facteur locaux ; la confirmation d'identité passe par le fournisseur. */
import {
  Alert,
  Badge,
  Button,
  Card,
  PasswordInput,
  PinInput,
  SegmentedControl,
  Select,
  Stack,
  Table,
  Text,
  Title,
} from '@mantine/core';
import { TAILLE_LABELS, TAILLES, type FacteursOut, type Preferences } from '@suivi/shared';
import { PageHeader } from '@suivi/ui';
import { notifications } from '@mantine/notifications';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import qrcode from 'qrcode-generator';
import { useState } from 'react';
import { errorMessage, get, post } from '../api';
import { ClesSecuriteCard } from '../components/ClesSecurite';
import { ContactCriseCompteCarte } from '../components/ContactCriseCompte';
import { CriteresMotDePasse } from '../components/CriteresMotDePasse';
import { ErrorAlert, fmtDate } from '../components/common';
import { usePresence } from '../realtime';
import { EditeurReglages } from '../notifications/Reglages';
import { useMe, usePreferences, useRefreshMe } from '../session';
import { etatSecondFacteur } from '../second-facteur';

interface MySession {
  id: string;
  ip: string | null;
  user_agent: string;
  created_at: string;
  last_seen_at: string;
  current: boolean;
}

export function AccountPage() {
  const me = useMe();
  usePresence('account');
  return (
    <Stack className="page">
      <PageHeader
        title="Mon compte"
        description={
          <>
            {me.user?.displayName} ({me.user?.username})
          </>
        }
      />
      <AffichageCard />
      <ContactCriseCompteCarte />
      <NotificationsCard />
      {me.user?.sso ? (
        <ConnexionUniqueCompteCard />
      ) : (
        <>
          <PasswordCard minLen={me.passwordMinLength} />
          <TotpCard />
          <ClesSecuriteCard />
        </>
      )}
      <SessionsCard />
    </Stack>
  );
}

/** Compte « connexion unique » (ADR 0114) : la double authentification est faite chez le fournisseur d'identité ; confirmer
    son identité (opérations sensibles) se fait par un aller-retour vers lui, qui redemande l'authentification. */
function ConnexionUniqueCompteCard() {
  const f = useQuery({ queryKey: ['account', 'factors'], queryFn: () => get<FacteursOut>('/api/account/factors') });
  const [err, setErr] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const confirmer = async () => {
    setErr(null);
    setEnvoi(true);
    try {
      const r = await post<{ url: string }>('/api/account/reauth/sso', { retour: window.location.pathname });
      window.location.assign(r.url);
    } catch (e) {
      setErr(errorMessage(e));
      setEnvoi(false);
    }
  };
  return (
    <Card withBorder>
      <Title order={2} size="h4" mb="xs">
        Connexion unique
      </Title>
      <Stack gap="xs">
        <Text size="sm">
          Vous vous connectez par votre fournisseur d’identité, qui vérifie votre mot de passe et votre double
          authentification : ils se gèrent chez lui, pas dans cette application.
        </Text>
        {f.data?.reauthJusqua && (
          <Text size="sm" role="status">
            Identité confirmée jusqu’à <span className="horodatage">{fmtDate(f.data.reauthJusqua)}</span>.
          </Text>
        )}
        {err && <Alert color="red">{err}</Alert>}
        <div>
          <Button variant="default" loading={envoi} onClick={() => void confirmer()}>
            Confirmer mon identité auprès du fournisseur
          </Button>
        </div>
      </Stack>
    </Card>
  );
}

/** Notifications : chaque personne règle les siennes ; son choix l'emporte sur celui de ses groupes et de ses rôles. */
function NotificationsCard() {
  return (
    <Card withBorder>
      <Title order={2} size="h4" mb="xs">
        Notifications
      </Title>
      <EditeurReglages
        url="/api/account/notifications"
        ecriture
        sujet="votre"
        etiquette="Mes réglages de notification"
        introduction="Pour chaque type de notification, choisissez de la recevoir dans l’application ou par courriel. « Non défini » reprend le réglage de vos groupes et de vos rôles ; « Activé » ou « Désactivé » prend le dessus sur eux. Sans aucun réglage, la notification s’affiche dans l’application et aucun courriel n’est envoyé."
      />
    </Card>
  );
}

const DENSITES = [
  { value: 'organisation', label: 'Organisation' },
  { value: 'compacte', label: 'Compacte' },
  { value: 'normale', label: 'Normale' },
  { value: 'confortable', label: 'Confortable' },
];
const THEMES = [
  { value: 'organisation', label: 'Organisation' },
  { value: 'auto', label: 'Système' },
  { value: 'clair', label: 'Clair' },
  { value: 'sombre', label: 'Sombre' },
];

/* Onglets de page à l'essai (demande du RSSI du 19/11/2026) : le réglage de leur forme (barre ou pastilles) est retiré
   de Mon compte (critique Verre, constat F89, 11/12/2026). Le fond bleu nuit n'existe plus (neon-verre.css habille les deux
   formes du même verre) : l'option nommait une teinte retirée. Une préférence déjà enregistrée n'est plus appliquée (Layout.tsx
   pose toujours la barre) ; aucune donnée n'est modifiée. */

/** Préférences d'affichage : enregistrées sur le serveur, appliquées sur tous les appareils de la personne. */
function AffichageCard() {
  const { prefs, save } = usePreferences();
  const [err, setErr] = useState<string | null>(null);
  const set = (patch: Partial<Preferences>) => {
    setErr(null);
    save(patch).catch((e: unknown) => setErr(errorMessage(e)));
  };
  return (
    <Card withBorder>
      <Title order={2} size="h4" mb="xs">
        Affichage
      </Title>
      <Text size="sm" c="dimmed" mb="sm" className="lecture">
        Enregistré sur le serveur : vos choix s’appliquent sur tous vos appareils. Le zoom du navigateur et la mise à
        l’échelle du système restent pris en compte.
      </Text>
      <Stack className="formulaire">
        <Select
          label="Taille d’affichage"
          description="« Automatique » agrandit le texte sur les très grands écrans (au-delà de 2560 px)."
          data={TAILLES.map((t) => ({ value: t, label: TAILLE_LABELS[t] }))}
          value={prefs.taille}
          allowDeselect={false}
          onChange={(v) => v && set({ taille: v as Preferences['taille'] })}
        />
        <div>
          <Text className="texte-moyen" size="sm" mb="2xs" id="densite-label">
            Densité
          </Text>
          <SegmentedControl
            aria-labelledby="densite-label"
            fullWidth
            data={DENSITES}
            value={prefs.densite}
            onChange={(v) => set({ densite: v as Preferences['densite'] })}
          />
        </div>
        <div>
          <Text className="texte-moyen" size="sm" mb="2xs" id="theme-label">
            Thème
          </Text>
          <SegmentedControl
            aria-labelledby="theme-label"
            fullWidth
            data={THEMES}
            value={prefs.theme}
            onChange={(v) => set({ theme: v as Preferences['theme'] })}
          />
        </div>
        <div>
          <Text className="texte-moyen" size="sm" mb="2xs">
            Ordre du menu
          </Text>
          <Text size="xs" c="dimmed" mb="xs" className="lecture">
            Glissez une famille ou une rubrique du menu à la souris pour la placer où vous voulez, ou placez-vous dessus
            et utilisez Alt + flèche haut ou bas.
          </Text>
          <Button variant="default" size="xs" disabled={!prefs.menu} onClick={() => set({ menu: undefined })}>
            Rétablir l’ordre par défaut
          </Button>
        </div>
        {err && <Alert color="red">{err}</Alert>}
      </Stack>
    </Card>
  );
}

function PasswordCard({ minLen }: { minLen: number }) {
  const refresh = useRefreshMe();
  const me = useMe();
  const [f, setF] = useState({ current: '', next: '', confirm: '' });
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <Card withBorder>
      <Title order={2} size="h4" mb="sm">
        Mot de passe
      </Title>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setErr(null);
          if (f.next !== f.confirm) return setErr('Les deux saisies ne correspondent pas.');
          setBusy(true);
          try {
            await post('/api/account/password', { current: f.current, next: f.next });
            await refresh();
            setF({ current: '', next: '', confirm: '' });
            notifications.show({
              color: 'teal',
              message: 'Mot de passe modifié. Vos autres sessions ont été fermées.',
            });
          } catch (x) {
            setErr(errorMessage(x));
          } finally {
            setBusy(false);
          }
        }}
      >
        <Stack className="formulaire">
          <PasswordInput
            label="Mot de passe actuel"
            autoComplete="current-password"
            required
            value={f.current}
            onChange={(e) => setF({ ...f, current: e.currentTarget.value })}
          />
          <PasswordInput
            label="Nouveau mot de passe"
            description={`Au moins ${minLen} caractères, 3 types de caractères, sans répétition ni suite.`}
            autoComplete="new-password"
            required
            value={f.next}
            onChange={(e) => setF({ ...f, next: e.currentTarget.value })}
          />
          <CriteresMotDePasse
            valeur={f.next}
            minLen={minLen}
            identifiants={[me.user?.username ?? '']}
            noms={[me.appName, me.orgName]}
            ancien={f.current}
          />
          <PasswordInput
            label="Confirmation"
            autoComplete="new-password"
            required
            value={f.confirm}
            onChange={(e) => setF({ ...f, confirm: e.currentTarget.value })}
          />
          {err && <Alert color="red">{err}</Alert>}
          <Button type="submit" loading={busy} w="fit-content">
            Changer le mot de passe
          </Button>
        </Stack>
      </form>
    </Card>
  );
}

function TotpCard() {
  const refresh = useRefreshMe();
  const me = useMe();
  // Critique Verre, constat F74 (11/12/2026) : l'état dit ici est celui du compte (même source et même libellé que la liste
  // des comptes de l'Administration), plus « Active et obligatoire » écrit en dur.
  const etat = etatSecondFacteur({
    totp: !!me.user?.totpEnabled,
    cles: me.user?.cles,
    obligatoire: me.mfaRequired,
  });
  const [pw, setPw] = useState('');
  const [data, setData] = useState<{ secret: string; uri: string } | null>(null);
  const [code, setCode] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const img = (() => {
    if (!data) return null;
    const q = qrcode(0, 'M');
    q.addData(data.uri);
    q.make();
    return q.createDataURL(6, 2);
  })();
  return (
    <Card withBorder>
      <Title order={2} size="h4" mb="xs">
        Double authentification
      </Title>
      <Text size="sm" c="dimmed" mb="sm" data-etat-second-facteur={etat.ton}>
        {etat.detail}
      </Text>
      {!data ? (
        <Stack className="formulaire">
          <PasswordInput
            label="Mot de passe"
            value={pw}
            onChange={(e) => setPw(e.currentTarget.value)}
            autoComplete="current-password"
          />
          <Button
            variant="light"
            w="fit-content"
            onClick={() =>
              post<{ secret: string; uri: string }>('/api/account/totp/begin', { password: pw })
                .then((d) => {
                  setData(d);
                  setErr(null);
                })
                .catch((x) => setErr(errorMessage(x)))
            }
          >
            {me.user?.totpEnabled ? 'Configurer un nouveau téléphone' : 'Configurer l’application d’authentification'}
          </Button>
        </Stack>
      ) : (
        <Stack className="formulaire">
          {img && (
            <div className="qr">
              <img src={img} alt="QR code de configuration" />
            </div>
          )}
          <PinInput
            length={6}
            type="number"
            oneTimeCode
            value={code}
            onChange={setCode}
            aria-label="Code à 6 chiffres"
            getInputProps={(i) => ({ 'aria-label': `Chiffre ${i + 1} sur 6` })}
          />
          <Button
            w="fit-content"
            disabled={code.length !== 6}
            onClick={() =>
              post('/api/account/totp/confirm', { code })
                .then(async () => {
                  await refresh();
                  setData(null);
                  setCode('');
                  notifications.show({ color: 'teal', message: 'Nouveau téléphone configuré.' });
                })
                .catch((x) => setErr(errorMessage(x)))
            }
          >
            Valider
          </Button>
        </Stack>
      )}
      {err && (
        <Alert color="red" mt="sm">
          {err}
        </Alert>
      )}
    </Card>
  );
}

function SessionsCard() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['account', 'sessions'], queryFn: () => get<MySession[]>('/api/account/sessions') });
  return (
    <Card withBorder>
      <Title order={2} size="h4" mb="sm">
        Sessions ouvertes
      </Title>
      <ErrorAlert error={q.error} />
      <div className="table-wrap" role="region" aria-label="Sessions ouvertes" tabIndex={0}>
        <Table>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Navigateur</Table.Th>
              <Table.Th>Adresse IP</Table.Th>
              <Table.Th>Dernière activité</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {(q.data ?? []).map((s) => (
              <Table.Tr key={s.id}>
                <Table.Td>
                  {s.user_agent.slice(0, 80) || '—'} {s.current && <Badge size="xs">cette session</Badge>}
                </Table.Td>
                <Table.Td className="mono">{s.ip}</Table.Td>
                <Table.Td className="nowrap">{fmtDate(s.last_seen_at)}</Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </div>
      <Button
        mt="sm"
        variant="default"
        w="fit-content"
        onClick={() =>
          post('/api/account/sessions/revoke-others').then(() =>
            qc.invalidateQueries({ queryKey: ['account', 'sessions'] }),
          )
        }
      >
        Fermer mes autres sessions
      </Button>
    </Card>
  );
}
