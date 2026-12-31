import { BarreFiltres } from '../components/BarreFiltres';
/* Module Vulnérabilités (ADR 0100, lots V6 et V6b) : onglet « Alertes ». Alertes décidées par la plateforme, par règle :
   critique (faille en P1 présente chez nous), simple (P2 exploitable sur un actif exposé directement sur Internet).
   Liste (niveau, faille, priorité et ses faits, présence en nombres que la personne lit, état : ouverte, prise en compte ou
   close, par qui et quand), filtre par état et par niveau (repris de l'adresse, `?niveau=` et `?etat=`, lien du résumé des
   notifications), fiche d'une alerte (ouverte par son titre ou par le lien d'une notification, `?alerte=`), prise en compte
   réservée au rôle RSSI (le serveur en juge et le dit dans la liste).
   Rappel discret dans l'en-tête du module quand une alerte critique est en cours. Aucun nom de machine, de domaine,
   d'adresse ni de périmètre : ils se lisent dans les écrans du module, selon les droits. Charte et CSP stricte (ADR 0006). */
import { Alert, Anchor, Button, Group, List, Modal, Pagination, Select, Stack, Table, Text } from '@mantine/core';
import {
  type AlerteVulnerabiliteDto,
  type FenetreAlertesDto,
  DEFINITION_RISQUE_ACCEPTE,
  MARQUE_RISQUE_ACCEPTE,
  FILTRE_ETAT_ALERTE_LIBELLES,
  FILTRES_ETAT_ALERTE,
  type FiltreEtatAlerte,
  PRISE_EN_COMPTE_RESERVEE,
  NIVEAU_ALERTE_LIBELLES,
  NIVEAUX_ALERTE,
  type NiveauAlerte,
  type PageAlertesVulnerabilites,
  pluriel,
} from '@suivi/shared';
import { DataTable, ErrorAlert, Page, StatusChip } from '@suivi/ui';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useAdresseModule } from './adresse';
import { EnteteVulnerabilites } from './EnteteVulnerabilites';
import { api, ApiError, get } from '../api';
import { useCan } from '../session';
import {
  CLE_ALERTES,
  CLE_FENETRE,
  ETAT_ALERTE_PUCE,
  libelleEtatAlerte,
  libelleExploitation,
  libelleFaille,
  libellePresences,
  NIVEAU_ALERTE_PUCE,
  resumePresence,
  resumeSuiviAlerte,
  urlAlerte,
  urlAlertes,
  urlFenetre,
  urlPriseEnCompte,
} from './alertes';
import { PrioriteFaits } from './FaillesDetectees';
import { PictosSources } from './PictoSource';
import { pictosExploitation } from './pictos-sources';
import { nombrePages } from './veille';
import { texteAlertesCritiquesEnCours } from './vue-ensemble';
import { NOMS_PAGINATION } from './pagination';
import { MiniBarre } from './Vocabulaire';

/** Niveau commun à toutes les alertes de la liste (au moins une), sinon null. */
export function niveauCommun(alertes: readonly Pick<AlerteVulnerabiliteDto, 'niveau'>[]): NiveauAlerte | null {
  const premier = alertes[0]?.niveau;
  return premier && alertes.every((a) => a.niveau === premier) ? premier : null;
}

/** Liste des alertes (sans état) : rendu testable hors navigateur. Critique Verre, constat F91 (11/12/2026) : quand toutes
    les alertes listées sont du même niveau, la colonne « Niveau » est masquée (le niveau est dit au-dessus de la liste) et
    la mention « risque accepté » passe dans la colonne « État ». */
export function AlertesTable({
  alertes,
  onOuvrir,
}: {
  alertes: AlerteVulnerabiliteDto[];
  onOuvrir: (id: string) => void;
}) {
  const colonneNiveau = niveauCommun(alertes) === null;
  // Refonte du 15/12/2026 : mini-barre des machines touchées que la personne lit, relative à l'alerte la plus étendue.
  const plusTouchee = Math.max(1, ...alertes.map((a) => a.machines.lisibles));
  return (
    <DataTable label="Alertes du module Vulnérabilités">
      <Table className="vx-alertes">
        <Table.Thead>
          <Table.Tr>
            {colonneNiveau && <Table.Th>Niveau</Table.Th>}
            <Table.Th>Faille</Table.Th>
            <Table.Th>Priorité</Table.Th>
            <Table.Th>Présence</Table.Th>
            <Table.Th>État</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {alertes.map((a) => (
            <Table.Tr key={a.id}>
              {colonneNiveau && (
                <Table.Td>
                  <StatusChip etat={NIVEAU_ALERTE_PUCE[a.niveau]}>{NIVEAU_ALERTE_LIBELLES[a.niveau]}</StatusChip>
                  {a.risqueAccepte && <StatusChip etat="neutre">{MARQUE_RISQUE_ACCEPTE}</StatusChip>}
                </Table.Td>
              )}
              <Table.Td className="vx-cellule-titre">
                <Anchor
                  component="button"
                  type="button"
                  onClick={() => onOuvrir(a.id)}
                  className="veille-texte vx-une-ligne"
                  title={a.titre}
                >
                  {a.titre}
                </Anchor>
                <Text size="xs" className="veille-code">
                  {libelleFaille(a)}
                </Text>
                {a.produit && (
                  <Text size="xs" c="dimmed">
                    Produit : {a.produit}
                  </Text>
                )}
              </Table.Td>
              <Table.Td>
                <PrioriteFaits p={a.priorite} />
              </Table.Td>
              <Table.Td>
                {a.etat !== 'close' && a.machines.lisibles > 0 && (
                  <MiniBarre
                    valeur={a.machines.lisibles}
                    max={plusTouchee}
                    teinte={a.niveau === 'critique' ? 'rose' : 'jaune'}
                  >
                    {pluriel(a.machines.lisibles, 'machine', 'machines')}
                  </MiniBarre>
                )}
                <Text size="xs">{libellePresences(a)}</Text>
                {resumePresence(a).map((l) => (
                  <Text key={l} size="xs" c="dimmed">
                    {l}
                  </Text>
                ))}
              </Table.Td>
              <Table.Td>
                <StatusChip etat={ETAT_ALERTE_PUCE[a.etat]}>{libelleEtatAlerte(a.etat)}</StatusChip>
                {!colonneNiveau && a.risqueAccepte && <StatusChip etat="neutre">{MARQUE_RISQUE_ACCEPTE}</StatusChip>}
                {resumeSuiviAlerte(a).map((l) => (
                  <Text key={l} size="xs" c="dimmed" className="horodatage">
                    {l}
                  </Text>
                ))}
              </Table.Td>
            </Table.Tr>
          ))}
          {alertes.length === 0 && (
            <Table.Tr>
              <Table.Td colSpan={colonneNiveau ? 5 : 4}>
                <Text size="sm" c="dimmed">
                  Aucune alerte ne correspond.
                </Text>
              </Table.Td>
            </Table.Tr>
          )}
        </Table.Tbody>
      </Table>
    </DataTable>
  );
}

/** Fiche d'une alerte (sans état) : faits, présence en nombres lisibles, suivi, liens vers les écrans du module. */
export function FicheAlerte({
  a,
  peutPrendreEnCompte,
  envoi = false,
  onPrendreEnCompte,
}: {
  a: AlerteVulnerabiliteDto;
  peutPrendreEnCompte: boolean;
  envoi?: boolean;
  onPrendreEnCompte: () => void;
}) {
  return (
    <Stack gap="sm">
      <Group gap="xs">
        <StatusChip etat={NIVEAU_ALERTE_PUCE[a.niveau]}>{NIVEAU_ALERTE_LIBELLES[a.niveau]}</StatusChip>
        <StatusChip etat={ETAT_ALERTE_PUCE[a.etat]}>{libelleEtatAlerte(a.etat)}</StatusChip>
        {a.risqueAccepte && <StatusChip etat="neutre">{MARQUE_RISQUE_ACCEPTE}</StatusChip>}
        <Text size="sm" className="veille-code">
          {libelleFaille(a)}
        </Text>
      </Group>
      {a.risqueAccepte && <Text size="sm">{DEFINITION_RISQUE_ACCEPTE}</Text>}
      {a.produit && <Text size="sm">Produit : {a.produit}</Text>}
      <PrioriteFaits p={a.priorite} />
      <Text size="sm">
        <strong>Exploitation avérée :</strong> <PictosSources sources={pictosExploitation(a.exploitation)} decoratif />{' '}
        {libelleExploitation(a)}
      </Text>
      <Text size="sm">
        <strong>Présence :</strong> {libellePresences(a) || 'aucune'}
      </Text>
      <List size="sm" spacing="2xs">
        {resumePresence(a).map((l) => (
          <List.Item key={l}>{l}</List.Item>
        ))}
      </List>
      <List size="sm" spacing="2xs" className="horodatage">
        {resumeSuiviAlerte(a).map((l) => (
          <List.Item key={l}>{l}</List.Item>
        ))}
      </List>
      <Text size="sm">
        Le détail (machines, actifs exposés, produits) se lit dans les écrans du module, selon vos droits :{' '}
        <Anchor component={Link} to="/vulnerabilites/failles">
          Failles détectées
        </Anchor>
        ,{' '}
        <Anchor component={Link} to="/vulnerabilites/veille">
          Veille
        </Anchor>
        ,{' '}
        <Anchor component={Link} to="/vulnerabilites/surface-externe">
          Surface externe
        </Anchor>
        .
      </Text>
      {a.etat === 'ouverte' &&
        (peutPrendreEnCompte ? (
          <Group>
            <Button color="red" loading={envoi} onClick={onPrendreEnCompte}>
              Pris en compte
            </Button>
            <Text size="xs" c="dimmed">
              Pour tout le monde ; tracé au journal. {PRISE_EN_COMPTE_RESERVEE}
            </Text>
          </Group>
        ) : (
          <Text size="xs" c="dimmed">
            {PRISE_EN_COMPTE_RESERVEE}
          </Text>
        ))}
    </Stack>
  );
}

const OPTIONS_ETAT = FILTRES_ETAT_ALERTE.map((v) => ({ value: v, label: FILTRE_ETAT_ALERTE_LIBELLES[v] }));
const OPTIONS_NIVEAU = [
  { value: '', label: 'Tous' },
  ...NIVEAUX_ALERTE.map((v) => ({ value: v, label: NIVEAU_ALERTE_LIBELLES[v] })),
];

/** Filtres demandés par l'adresse (lien du résumé des notifications : `?niveau=simple&etat=ouverte`) ; valeur inconnue :
    filtre par défaut. */
export function filtresDepuisAdresse(p: URLSearchParams): {
  etat: FiltreEtatAlerte | null;
  niveau: NiveauAlerte | null;
} {
  const e = p.get('etat');
  const n = p.get('niveau');
  return {
    etat: (FILTRES_ETAT_ALERTE as readonly string[]).includes(e ?? '') ? (e as FiltreEtatAlerte) : null,
    niveau: (NIVEAUX_ALERTE as readonly string[]).includes(n ?? '') ? (n as NiveauAlerte) : null,
  };
}

/** Niveau commun dit au-dessus de la liste quand la colonne « Niveau » est masquée (« · toutes de niveau critique »). */
export function libelleNiveauCommun(
  alertes: readonly Pick<AlerteVulnerabiliteDto, 'niveau'>[],
  total = alertes.length,
): string {
  const n = niveauCommun(alertes);
  if (!n) return '';
  if (total > alertes.length) return ` · niveau ${n} pour toutes celles de cette page`;
  return ` · ${alertes.length > 1 ? 'toutes de' : 'de'} niveau ${n}`;
}

export function AlertesPage() {
  const can = useCan();
  const qc = useQueryClient();
  const lire = can('vulnerabilites', 'lire');
  // Critique Verre, constat F27 (11/12/2026) : l'adresse est la seule source des filtres et de la fiche ouverte (lien d'une
  // notification compris) ; ouvrir une fiche garde les filtres, le retour arrière la referme (adresse.ts).
  const { params, regler, ouvrir, fermer } = useAdresseModule();
  const ouverte = params.get('alerte');
  const demandes = filtresDepuisAdresse(params);
  const etat: FiltreEtatAlerte = demandes.etat ?? 'actives';
  const niveau: NiveauAlerte | '' = demandes.niveau ?? '';
  const [page, setPage] = useState(1);
  // Un autre filtre, d'où qu'il vienne (réglage, lien de notification, retour arrière) : première page.
  useEffect(() => setPage(1), [etat, niveau]);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<unknown>(null);
  const liste = useQuery({
    queryKey: [...CLE_ALERTES, 'liste', etat, niveau, page],
    queryFn: () => get<PageAlertesVulnerabilites>(urlAlertes({ etat, niveau }, page)),
    enabled: lire,
  });
  const fiche = useQuery({
    queryKey: [...CLE_ALERTES, 'fiche', ouverte],
    queryFn: () => get<AlerteVulnerabiliteDto>(urlAlerte(ouverte!)),
    enabled: lire && !!ouverte,
    retry: false,
  });
  const prendre = async (a: AlerteVulnerabiliteDto) => {
    setEnvoi(true);
    setErreur(null);
    try {
      await api('POST', urlPriseEnCompte(a.id), { ifMatch: a.version });
    } catch (e) {
      setErreur(
        e instanceof ApiError && e.status === 412
          ? new Error('L’alerte a changé depuis son affichage : vérifiez-la, puis recommencez.')
          : e,
      );
    } finally {
      setEnvoi(false);
      await qc.invalidateQueries({ queryKey: CLE_ALERTES });
    }
  };
  if (!lire)
    return (
      <Page>
        <Alert>Vous ne disposez pas du droit de lire les vulnérabilités.</Alert>
      </Page>
    );
  const pages = liste.data ? nombrePages(liste.data.total, liste.data.parPage) : 1;
  return (
    <Page>
      <EnteteVulnerabilites
        title="Alertes"
        description="Alertes décidées par la plateforme, par règle, jamais par l’assistant : critique quand une faille en P1 est présente chez nous (exploitation avérée, ou montée en P1 sur une machine en fin de support ou par une machine interne vulnérable ; faille détectée par Tenable, déclarée par un produit surveillé ou exposée sur Internet) ; simple quand une faille en P2 est exploitable (code d’exploitation ou preuve de concept connus) et exposée directement sur Internet (actif vu par AlgoLightHouse). Une alerte par faille ; elle se met à jour sans se rejouer et se clôt d’elle-même quand la faille n’est plus présente, est traitée ou passe sous le seuil. Seul le RSSI peut prendre en compte une alerte. Les nombres ne comptent que ce que vous pouvez lire."
      />
      <Stack>
        <ErrorAlert error={liste.error} />
        <BarreFiltres label="Alertes">
          <Select
            label="État"
            data={OPTIONS_ETAT}
            value={etat}
            allowDeselect={false}
            onChange={(v) => regler({ etat: !v || v === 'actives' ? null : v })}
          />
          <Select
            label="Niveau"
            data={OPTIONS_NIVEAU}
            value={niveau}
            allowDeselect={false}
            onChange={(v) => regler({ niveau: v || null })}
          />
        </BarreFiltres>
        {liste.data && (
          <>
            <Text size="sm" c="dimmed">
              {liste.data.total} alerte{liste.data.total > 1 ? 's' : ''}
              {libelleNiveauCommun(liste.data.elements, liste.data.total)}
            </Text>
            <AlertesTable alertes={liste.data.elements} onOuvrir={(id) => ouvrir('alerte', id)} />
            {pages > 1 && (
              <Pagination
                {...NOMS_PAGINATION}
                value={page}
                onChange={setPage}
                total={pages}
                aria-label="Pages des alertes"
              />
            )}
          </>
        )}
      </Stack>
      <Modal
        closeButtonProps={{ 'aria-label': 'Fermer la fiche' }}
        opened={!!ouverte}
        onClose={() => {
          setErreur(null);
          fermer('alerte');
        }}
        title={fiche.data?.titre ?? 'Alerte'}
        size="lg"
        centered
        lockScroll={false}
      >
        <ErrorAlert error={erreur ?? fiche.error} />
        {fiche.data && (
          <FicheAlerte
            a={fiche.data}
            peutPrendreEnCompte={liste.data?.peutPrendreEnCompte ?? false}
            envoi={envoi}
            onPrendreEnCompte={() => void prendre(fiche.data!)}
          />
        )}
      </Modal>
    </Page>
  );
}

/** Rappel discret dans l'en-tête du module quand une alerte critique est en cours (ouverte ou prise en compte). */
export function RappelAlertesCritiquesVue({ enCours }: { enCours: number }) {
  if (enCours < 1) return null;
  return (
    <div className="ac-rappel" role="status">
      <span>{texteAlertesCritiquesEnCours(enCours)}.</span>
      <Anchor component={Link} to="/vulnerabilites/alertes" size="sm">
        Voir les alertes
      </Anchor>
    </div>
  );
}

export function RappelAlertesCritiques() {
  const lire = useCan()('vulnerabilites', 'lire');
  const q = useQuery({
    queryKey: CLE_FENETRE,
    queryFn: () => get<FenetreAlertesDto>(urlFenetre()),
    enabled: lire,
    refetchInterval: 60_000,
    retry: false,
  });
  if (!lire || !q.data) return null;
  return <RappelAlertesCritiquesVue enCours={q.data.enCours} />;
}
