/* Ce qu'un outil montre d'une intégration qu'il exploite (ADR 0076, addendum du 19/11/2026) : l'état en lecture seule
   (dernière synchronisation, erreur éventuelle) et un lien « Configurer l'intégration » vers la carte de la page Plateforme,
   visible seulement de qui peut administrer les intégrations (décision du RSSI du 19/11/2026, lot F1). Lot F1 : fréquence
   de la synchronisation automatique et prochaine synchronisation prévue, en lecture. Aucun réglage, aucune clé, aucun bouton de test ni de synchronisation :
   tout cela vit dans la carte. Composants sans état (droit passé par l'appelant), réutilisables par un futur outil.
   Lot N1 : nature « import » (Nessus, import de fichier) : « Dernier import : date, N machines », sans fréquence.
   Style « Verre » (décision du RSSI du 02/12/2026, « couper franchement ») : une ligne par connecteur (pastille, nom, date
   de la dernière synchronisation), le détail et le lien de configuration s'ouvrent au clic (repli .etat-connecteur). */
import { Anchor, Group, Stack, Text } from '@mantine/core';
import { StatusChip, type Etat } from '@suivi/ui';
import { Link } from 'react-router';
import { fmtDate } from '../components/common';
import { useStyleVerre } from '../session';
import {
  dateDerniereSynchronisation,
  erreurSynchronisation,
  etatConnecteur,
  etatImport,
  type ConnecteurLu,
  texteFrequence,
  texteProchaine,
} from './etat-integration';
import { LIEN_INTEGRATIONS } from './integrations';

/** Lien vers la carte « Intégrations » de la Plateforme ; rien sans le droit de les administrer
    (`integrations:administrer`, décision du RSSI du 19/11/2026). */
export function LienConfigurerIntegration({ visible, size = 'sm' }: { visible: boolean; size?: 'xs' | 'sm' }) {
  if (!visible) return null;
  return (
    <Anchor component={Link} to={LIEN_INTEGRATIONS} size={size}>
      Configurer l’intégration
    </Anchor>
  );
}

/** État en lecture seule des connecteurs d'un type, puis le lien de configuration. `qualifier` remplace l'état par défaut
    (pastille) ; `detail` ajoute un complément en lecture (bilan, périmètres non reliés). */
export function EtatIntegration<C extends ConnecteurLu>({
  type,
  connecteurs,
  peutConfigurer,
  nature = 'synchronisation',
  qualifier = nature === 'import' ? etatImport : etatConnecteur,
  detail,
  apresDate,
}: {
  /** Nom de l'outil (« Tenable Security Center », « AlgoLightHouse »). */
  type: string;
  connecteurs: readonly C[];
  /** Droit d'administrer les intégrations (`integrations:administrer`), calculé par l'appelant : seul il montre le lien. */
  peutConfigurer: boolean;
  /** Lot N1 : « import » pour un connecteur alimenté par import de fichier (libellés propres, pas de fréquence). */
  nature?: 'synchronisation' | 'import';
  qualifier?: (c: C) => { libelle: string; etat: Etat };
  detail?: (c: C) => string | null | undefined;
  /** Complément de la ligne de date (lot N1 : nombre de machines du dernier import). */
  apresDate?: (c: C) => string | null | undefined;
}) {
  const imp = nature === 'import';
  const verre = useStyleVerre();
  return (
    <Stack gap="xs" component="section" aria-label={`État de l’intégration ${type}`}>
      {connecteurs.length === 0 ? (
        <Text size="sm" c="dimmed" role="status">
          Aucune instance {type} n’est configurée.
          {peutConfigurer ? '' : ' Un administrateur des intégrations l’ajoute dans la page Plateforme.'}
        </Text>
      ) : (
        connecteurs.map((c) => {
          const q = qualifier(c);
          const date = dateDerniereSynchronisation(c);
          const erreur = erreurSynchronisation(c);
          const complement = detail?.(c);
          const suite = apresDate?.(c);
          if (verre)
            return (
              <details key={c.integrationId} className="etat-connecteur">
                <summary>
                  <StatusChip etat={q.etat}>{q.libelle}</StatusChip>
                  <span className="etat-connecteur__nom texte-titre">{c.nom}</span>
                  <span>
                    {imp ? 'importé ' : 'synchronisé '}
                    {date ? (
                      <>
                        le <span className="horodatage">{fmtDate(date)}</span>
                      </>
                    ) : (
                      'pas encore'
                    )}
                  </span>
                </summary>
                <div className="etat-connecteur__detail">
                  <Text size="sm">
                    {imp ? 'Dernier import' : 'Dernière synchronisation'} :{' '}
                    {date ? (
                      <span className="horodatage">{fmtDate(date)}</span>
                    ) : imp ? (
                      'aucun pour le moment'
                    ) : (
                      'aucune pour le moment'
                    )}
                    {date && suite ? `, ${suite}` : ''}
                    {!imp && c.derniereCompleteLe && c.derniereCompleteLe !== date && (
                      <>
                        {' '}
                        · dernière complète : <span className="horodatage">{fmtDate(c.derniereCompleteLe)}</span>
                      </>
                    )}
                  </Text>
                  {c.frequenceHeures !== undefined && (
                    <Text size="sm">
                      {texteFrequence(c.frequenceHeures)} · {texteProchaine(c.prochaineSynchronisation ?? null)}
                      {c.prochaineSynchronisation && (
                        <span className="horodatage">{fmtDate(c.prochaineSynchronisation)}</span>
                      )}
                    </Text>
                  )}
                  {erreur && (
                    <Text size="sm" role="status">
                      <strong>{imp ? 'Erreur du dernier import :' : 'Erreur de la dernière synchronisation :'}</strong>{' '}
                      {erreur}
                    </Text>
                  )}
                  {complement && (
                    <Text size="sm" role="status">
                      {complement}
                    </Text>
                  )}
                  <LienConfigurerIntegration visible={peutConfigurer} />
                </div>
              </details>
            );
          return (
            <Group key={c.integrationId} gap="sm" wrap="nowrap" align="flex-start">
              <StatusChip etat={q.etat}>{q.libelle}</StatusChip>
              <Stack gap="2xs">
                <Text className="texte-titre" size="sm">
                  {c.nom}
                </Text>
                <Text size="xs" c="dimmed">
                  {imp ? 'Dernier import' : 'Dernière synchronisation'} :{' '}
                  {date ? (
                    <span className="horodatage">{fmtDate(date)}</span>
                  ) : imp ? (
                    'aucun pour le moment'
                  ) : (
                    'aucune pour le moment'
                  )}
                  {date && suite ? `, ${suite}` : ''}
                  {!imp && c.derniereCompleteLe && c.derniereCompleteLe !== date && (
                    <>
                      {' '}
                      · dernière complète : <span className="horodatage">{fmtDate(c.derniereCompleteLe)}</span>
                    </>
                  )}
                </Text>
                {c.frequenceHeures !== undefined && (
                  <Text size="xs" c="dimmed">
                    {texteFrequence(c.frequenceHeures)} · {texteProchaine(c.prochaineSynchronisation ?? null)}
                    {c.prochaineSynchronisation && (
                      <span className="horodatage">{fmtDate(c.prochaineSynchronisation)}</span>
                    )}
                  </Text>
                )}
                {erreur && (
                  <Text size="xs" role="status">
                    <strong>{imp ? 'Erreur du dernier import :' : 'Erreur de la dernière synchronisation :'}</strong>{' '}
                    {erreur}
                  </Text>
                )}
                {complement && (
                  <Text size="xs" c="dimmed" role="status">
                    {complement}
                  </Text>
                )}
              </Stack>
            </Group>
          );
        })
      )}
      {peutConfigurer && (!verre || connecteurs.length === 0) && (
        <div>
          <LienConfigurerIntegration visible />
        </div>
      )}
    </Stack>
  );
}
