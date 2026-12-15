/* Instance de test (ADR 0065, addendum du 15/12/2026) : panneau de la Configuration système, affiché seulement en recette
   locale (adresse « localhost » et double authentification désactivée, lu sur le serveur) et pour le droit
   `administration:administrer`. Deux boutons : « Charger les données de test » (jeu fictif complet ; refusé si l'instance
   contient déjà des données) et « Tout effacer » (installation neuve, compte recette / recette recréé ; phrase à recopier).
   Après l'effacement, la session n'existe plus : la session locale est fermée et l'écran revient à la connexion. */
import { Alert, Button, Card, Group, List, Stack, Text, Title } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ConfirmDialog } from '@suivi/ui';
import type { InstanceDeTestChargee, InstanceDeTestEffacee, InstanceDeTestEtat } from '@suivi/shared';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ApiError, api, get } from '../api';
import { useCan } from '../session';
import { closeLocalSession, SESSION_CHANNEL } from '../logout';
import { ErrorAlert } from './common';

export const CLE_INSTANCE_DE_TEST = ['admin', 'instance-de-test'] as const;

/** Le panneau n'apparaît qu'en recette locale, pour qui administre la plateforme. */
export const panneauInstanceDeTestVisible = (etat: Pick<InstanceDeTestEtat, 'active'> | undefined, peut: boolean) =>
  peut && etat?.active === true;

export function InstanceDeTestPanel() {
  const can = useCan();
  const peut = can('administration', 'administrer');
  const qc = useQueryClient();
  const nav = useNavigate();
  const q = useQuery({
    queryKey: CLE_INSTANCE_DE_TEST,
    queryFn: () => get<InstanceDeTestEtat>('/api/admin/instance-de-test'),
    enabled: peut,
  });
  const [action, setAction] = useState<'charger' | 'effacer' | null>(null);
  const [confirmer, setConfirmer] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [resultat, setResultat] = useState<InstanceDeTestChargee | null>(null);
  if (!panneauInstanceDeTestVisible(q.data, peut)) return null;
  const etat = q.data!;

  async function charger() {
    setAction('charger');
    setError(null);
    setResultat(null);
    try {
      const r = await api<InstanceDeTestChargee>('POST', '/api/admin/instance-de-test/donnees');
      setResultat(r);
      notifications.show({ color: 'teal', message: r.message });
      // Toutes les rubriques changent : les données déjà lues sont relues.
      await qc.invalidateQueries();
    } catch (e) {
      setError(e);
    } finally {
      setAction(null);
    }
  }

  async function effacer() {
    setAction('effacer');
    setError(null);
    setResultat(null);
    try {
      const r = await api<InstanceDeTestEffacee>('POST', '/api/admin/instance-de-test/effacement', {
        body: { confirm: etat.phrase },
      });
      // Les comptes ont été recréés : la session de cet onglet (et des autres) n'existe plus.
      await closeLocalSession(qc);
      if (typeof BroadcastChannel !== 'undefined') {
        const canal = new BroadcastChannel(SESSION_CHANNEL);
        canal.postMessage('logout');
        canal.close();
      }
      notifications.show({ color: 'teal', title: 'Instance remise à neuf', message: r.message, autoClose: false });
      nav('/', { replace: true });
    } catch (e) {
      setError(e);
      setAction(null);
    }
  }

  const occupe = action !== null;
  const nonVide = error instanceof ApiError && error.data?.reason === 'non_vide';
  return (
    <Card withBorder padding="md" className="instance-de-test" aria-labelledby="instance-de-test-titre">
      <Stack gap="sm">
        <Title order={2} size="h3" id="instance-de-test-titre">
          Instance de test
        </Title>
        <Text size="sm">
          Recette locale (adresse « localhost », double authentification désactivée) : chargez un jeu de données
          entièrement fictif dans toutes les rubriques, ou effacez tout pour revenir à une installation neuve avec le
          compte « {etat.compte} » (mot de passe « {etat.compte} »). Ces actions n’existent pas sur un serveur réel.
        </Text>
        <ErrorAlert error={error} />
        {nonVide && (
          <Alert color="orange" role="status">
            Les données de test se chargent sur une instance vide : utilisez « Tout effacer », reconnectez-vous, puis
            chargez-les.
          </Alert>
        )}
        {resultat && (
          <Alert color="teal" role="status" title={resultat.message}>
            <List size="sm">
              {resultat.rubriques
                .filter((r) => r.nombre > 0)
                .map((r) => (
                  <List.Item key={r.rubrique}>
                    {r.rubrique} : {r.nombre}
                  </List.Item>
                ))}
            </List>
            {resultat.avertissements.map((a) => (
              <Text size="sm" key={a}>
                {a}
              </Text>
            ))}
          </Alert>
        )}
        {action === 'charger' && (
          <Text size="sm" role="status">
            Chargement en cours (environ une minute)…
          </Text>
        )}
        <Group>
          <Button loading={action === 'charger'} disabled={occupe} onClick={() => void charger()}>
            Charger les données de test
          </Button>
          <Button color="red" loading={action === 'effacer'} disabled={occupe} onClick={() => setConfirmer(true)}>
            Tout effacer…
          </Button>
        </Group>
      </Stack>
      <ConfirmDialog
        opened={confirmer}
        title="Tout effacer"
        message={`Toutes les données, tous les comptes et tous les réglages sont effacés : l’instance revient à une installation neuve. Le compte « ${etat.compte} » est recréé et vous devrez vous reconnecter. Le journal d’audit est conservé.`}
        confirmLabel="Tout effacer"
        phrase={etat.phrase}
        onClose={() => setConfirmer(false)}
        onConfirm={effacer}
      />
    </Card>
  );
}
