/* Objectifs, indicateurs et processus du SMSI : interface de l'outil de suivi historique reprise dans le Pilotage
   (vues « Par processus », « Par objectif », « Vue compacte » et « Boîtes de pilotage », ajout, fiches, mesures, tendance,
   source de la valeur). Les états sont calculés par les fonctions partagées testées en parité
   (packages/shared/src/tableau-de-bord.ts) ; les indicateurs « calculés » sont alimentés par les autres modules, aucune
   valeur n'est estimée. Présentation « compact Studio » (refonte Neon, lot 3) : cible violette, valeur mesurée et état en
   blocs colorés, « Non atteint » signalé par un pictogramme et un halo animé, flèches d'évolution animées ; la flèche décrit
   la variation de la valeur, l'état sa comparaison à la cible selon l'opérateur (objectifs-presentation.ts). */
import { Anchor, Badge, Button, Card, Group, Menu, Progress, Stack, Table, Tabs, Text } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import {
  indicateursSynthese,
  objectifsParProcessus,
  objectifsPilotage,
  valeurIndicateur,
  type EtatIndicateur,
  type IndicateurObjectif,
  type ObjectifPilotage,
  pluriel,
  accord,
} from '@suivi/shared';
import { DataTable, NeonAnneau } from '@suivi/ui';
import { get } from '../api';
import { BoiteOutils } from '../components/BarreOutils';
import { ErrorAlert } from '../components/common';
import { Explication } from '../components/Explication';
import { ficheCliquable } from '../fiche-cliquable';
import { notifications } from '@mantine/notifications';

import { useCan, useStyleVerre } from '../session';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { FicheIndicateur, FicheObjectif, FicheProcessus, texte, useEcriture, type Ligne } from './FichesObjectifs';
import { etatDePerimetre } from './perimetre-etat';
import {
  cibleLisible,
  compterParEtat,
  EXPLICATIONS_ETAT,
  FILTRES_ETAT,
  jour,
  LIBELLES_ETAT,
  LIBELLES_TENDANCE,
  pireEtat,
  sensTendance,
  valeurLisible,
} from './objectifs-presentation';

const COULEURS_ETAT: Record<EtatIndicateur, string> = { ok: 'green', ko: 'red', na: 'gray', undef: 'orange' };
const rows = (v: unknown): Ligne[] =>
  Array.isArray(v) ? (v.filter((x) => x && typeof x === 'object') as Ligne[]) : [];
type Vue = 'processus' | 'objectif' | 'compacte' | 'boites';
interface Boite {
  ref: string;
  actionsOuvertes: number | null;
  actionsEnRetard: number | null;
  risques: number | null;
  series: number | null;
  prochaineEcheance: string | null;
}
type Ouvert = { type: 'processus' | 'objectif' | 'indicateur'; id: string } | null;

/** Triangle d'avertissement, décoratif : le libellé « Non atteint » porte l'information. */
function Avertissement() {
  return (
    <svg
      className="objectifs-avertissement"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10.3 4.6a2 2 0 0 1 3.4 0l8 13.9a2 2 0 0 1-1.7 3H4a2 2 0 0 1-1.7-3Z" />
      <path d="M12 9v5m0 3h.01" />
    </svg>
  );
}

/** Puce d'état (légende, boîtes) : mêmes libellés que les blocs, pictogramme pour « Non atteint ». */
function EtatObjectifs({ etat }: { etat: EtatIndicateur }) {
  return (
    <Badge
      color={COULEURS_ETAT[etat]}
      variant="light"
      data-etat={etat}
      className="objectifs-puce"
      leftSection={etat === 'ko' ? <Avertissement /> : undefined}
    >
      {LIBELLES_ETAT[etat]}
    </Badge>
  );
}

/** Flèche d'évolution numérique (hausse, baisse, stable) ; rien sans tendance connue. */
function Tendance({ valeur }: { valeur: IndicateurObjectif['tendance'] }) {
  const sens = sensTendance(valeur);
  if (!sens) return null;
  return (
    <svg
      className="objectifs-tendance"
      data-tendance={sens}
      viewBox="0 0 16 16"
      role="img"
      aria-label={`Tendance : ${LIBELLES_TENDANCE[sens]}`}
    >
      <path
        d={
          sens === 'hausse' ? 'M3 13 13 3M5 3h8v8' : sens === 'baisse' ? 'M3 3 13 13M5 13h8V5' : 'M2 8h12m-4-4 4 4-4 4'
        }
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </svg>
  );
}

const TRACES_ENTETE = {
  indicateur: 'M5 5h12M5 10h12M5 15h8M2 5h.01M2 10h.01M2 15h.01',
  cible: 'M10 1v3m0 12v3M1 10h3m12 0h3',
  mesure: 'M3 16h14M5 13V9m5 4V3m5 10V6',
  etat: 'M10 2 17 5v5c0 4-3 7-7 8-4-1-7-4-7-8V5Zm-3 8 2 2 4-4',
  source: 'M6 2v4m8-4v4M3 8h14m-10 4h3',
} as const;
/** En-tête de colonne centré, avec pictogramme : les noms des colonnes restent lisibles dans toutes les vues. */
function EnteteColonne({ type, libelle }: { type: keyof typeof TRACES_ENTETE; libelle: string }) {
  return (
    <span className="objectifs-entete-colonne" data-type={type}>
      <svg
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {type === 'cible' && (
          <>
            <circle cx="10" cy="10" r="5.5" />
            <circle cx="10" cy="10" r="2" />
          </>
        )}
        {type === 'source' && <rect x="3" y="4" width="14" height="13" rx="2" />}
        <path d={TRACES_ENTETE[type]} />
      </svg>
      <span>{libelle}</span>
    </span>
  );
}

/** Origine de la valeur (source du calcul ou date de la mesure) et dernière valeur historique. */
function SourceIndicateur({ indicateur: i }: { indicateur: IndicateurObjectif }) {
  if (!i.source && !i.historique) return null;
  return (
    <span className="objectifs-source">
      {i.source && <span>{i.calcule ? i.source : jour(i.source)}</span>}
      {i.historique && (
        <span>
          {i.historique.periode} : {i.historique.valeur}
        </span>
      )}
    </span>
  );
}

function CibleIndicateur({ indicateur: i, compacte = false }: { indicateur: IndicateurObjectif; compacte?: boolean }) {
  return (
    <div className="objectifs-donnee objectifs-donnee--cible" data-compacte={compacte || undefined}>
      <span className="objectifs-donnee-label">Cible à atteindre</span>
      {/* Critique Verre, constat F37 (11/12/2026) : une cible sans opérateur ni valeur se dit « Non renseignée » au lieu
          de « ? – ». */}
      <strong>{cibleLisible(i.cible)}</strong>
      {!compacte && <span className="objectifs-source">Valeur attendue</span>}
    </div>
  );
}

function MesureIndicateur({ indicateur: i, compacte = false }: { indicateur: IndicateurObjectif; compacte?: boolean }) {
  return (
    <div className="objectifs-donnee objectifs-donnee--mesure" data-etat={i.etat} data-compacte={compacte || undefined}>
      <span className="objectifs-donnee-label">Valeur mesurée</span>
      <span className="objectifs-mesure-chiffre">
        <strong className="objectifs-valeur" data-etat={i.etat}>
          {valeurLisible(i.valeur)}
        </strong>
        <Tendance valeur={i.tendance} />
      </span>
      {!compacte && <SourceIndicateur indicateur={i} />}
    </div>
  );
}

function EtatIndicateurBloc({ etat, compacte = false }: { etat: EtatIndicateur; compacte?: boolean }) {
  return (
    <div className="objectifs-donnee objectifs-donnee--etat" data-etat={etat} data-compacte={compacte || undefined}>
      <span className="objectifs-donnee-label">État</span>
      <strong className="objectifs-etat-libelle">
        {etat === 'ko' && <Avertissement />}
        <span>{LIBELLES_ETAT[etat]}</span>
      </strong>
      {!compacte && <span className="objectifs-source">{EXPLICATIONS_ETAT[etat]}</span>}
    </div>
  );
}

export function ObjectifsProcessus({ smsi, vue = 'processus' }: { smsi: string; vue?: Vue }) {
  const verre = useStyleVerre();
  const can = useCan(),
    modifiable = can('pilotage', 'modifier'),
    [ouvert, setOuvert] = useState<Ouvert>(null),
    [etat, setEtat] = useState('all'),
    { ecrire, erreur } = useEcriture(smsi);
  const q = useQuery({
    queryKey: ['grc', smsi, 'legacy-objectifs'],
    queryFn: async () => etatDePerimetre(await get<Record<string, unknown>>('/api/suivi/etat'), smsi),
  });
  // Les anciennes adresses gardent la priorité de recherche de leur fiche.
  const vueActive = verre ? (vue === 'boites' || vue === 'processus' ? 'processus' : 'objectif') : vue;
  const boites = useQuery({
    queryKey: ['grc', smsi, 'legacy-objectifs', 'boites'],
    queryFn: () => get<Boite[]>(`/api/grc/${smsi}/pilotage/boites`),
    enabled: vueActive === 'boites' || (verre && vueActive === 'processus'),
  });
  const donnees = q.data;

  const objectifs = donnees ? objectifsPilotage(donnees) : [];
  const parProcessus = donnees ? objectifsParProcessus(donnees) : null;
  const synthese = donnees ? indicateursSynthese(donnees) : null;
  const rProcessus = rows(donnees?.processes),
    rObjectifs = rows(donnees?.objectives),
    rIndicateurs = rows(donnees?.indicators);
  const ligne = (liste: Ligne[], id: string) => liste.find((x) => texte(x.id) === id);
  // Critique Verre, constats F35 et F37 (11/12/2026) : processus nommés (code en info-bulle), colonne « Relevé / source »
  // masquée quand aucun indicateur n'en a.
  const nomProcessus = (code: string) => texte(ligne(rProcessus, code)?.name) || code;
  const sourceVide = objectifs.every((o) => o.indicateurs.every((i) => !i.source && !i.historique));
  const garde = (i: IndicateurObjectif) => etat === 'all' || i.etat === etat;
  const comptes = compterParEtat(objectifs.flatMap((o) => o.indicateurs));
  const ajouter = async (cle: 'processes' | 'objectives' | 'indicators', corps: unknown = {}) => {
    const r = await ecrire('POST', cle, corps);
    if (r && typeof r.id === 'string')
      setOuvert({
        type: cle === 'processes' ? 'processus' : cle === 'objectives' ? 'objectif' : 'indicateur',
        id: r.id,
      });
  };
  const ouvrirIndicateur = (id: string) => setOuvert({ type: 'indicateur', id });
  const ouvrirObjectif = (id: string) => setOuvert({ type: 'objectif', id });
  // Ouverture depuis une autre page (`?fiche=<identifiant>`, SWOT construit depuis les fiches, ADR 0116) : la fiche de
  // l'indicateur ou de l'objectif du périmètre affiché, une fois l'état chargé ; le paramètre est ensuite retiré.
  const [params, setParams] = useSearchParams();
  const ficheDemandee = params.get('fiche');
  useEffect(() => {
    if (!ficheDemandee || !donnees) return;
    const ordre = vue === 'objectif' ? (['objectif', 'indicateur'] as const) : (['indicateur', 'objectif'] as const);
    const type = ordre.find((t) => ligne(t === 'objectif' ? rObjectifs : rIndicateurs, ficheDemandee));
    if (type) setOuvert({ type, id: ficheDemandee });
    else
      notifications.show({ color: 'red', message: 'Fiche introuvable ou non accessible dans le périmètre affiché.' });
    setParams(
      (p) => {
        p.delete('fiche');
        return p;
      },
      { replace: true },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ficheDemandee, donnees]);

  const correspond = (o: ObjectifPilotage) => etat === 'all' || o.indicateurs.some(garde);
  const dalles = (liste: ObjectifPilotage[]) => (
    <div className="vb-dalles vb-resultats">
      {liste.filter(correspond).map((o) => {
        const brut = ligne(rObjectifs, o.id);
        const enjeux = Array.isArray(brut?.enjeux) ? brut.enjeux.map(texte) : [];
        const total = o.indicateurs.length;
        // Même priorité que bilanObjectifs, indépendamment du filtre de la page.
        const bilan = o.indicateurs.some((i) => i.etat === 'ko')
          ? 'ko'
          : total && o.atteints === total
            ? 'ok'
            : 'incomplet';
        const statut = bilan === 'ko' ? 'Hors cible' : bilan === 'ok' ? 'Atteint' : 'À compléter';
        return (
          <article className="vb-dalle vb-objectif" key={o.id} data-bilan={bilan}>
            <button type="button" className="vb-titre" onClick={() => ouvrirObjectif(o.id)}>
              <small className="vb-repere">
                {o.id}
                {total > 0 && (
                  <span>
                    {o.atteints}/{total} · {statut}
                  </span>
                )}
              </small>
              {o.nom}
            </button>
            {total > 0 && <progress aria-label={`Indicateurs atteints pour ${o.nom}`} value={o.atteints} max={total} />}
            <Text size="sm" className="vb-pilote">
              {[
                vueActive !== 'processus' && o.processus.map(nomProcessus).join(', '),
                o.responsable || 'Responsable à définir',
                o.echeance && jour(o.echeance),
              ]
                .filter(Boolean)
                .join(' · ')}
            </Text>
            {vueActive === 'objectif' && enjeux.length > 0 && (
              <details>
                <summary>Enjeux associés ({enjeux.length})</summary>
                <ul>
                  {enjeux.map((e, index) => (
                    <li key={index}>{e}</li>
                  ))}
                </ul>
              </details>
            )}
            {!total && <Text size="sm">Aucun indicateur</Text>}
            {o.indicateurs.filter(garde).map((i) => (
              <div key={i.id} className="vb-mesure" data-resultat={i.etat}>
                <button type="button" className="vb-titre" onClick={() => ouvrirIndicateur(i.id)}>
                  {i.nom}
                  {i.calcule ? ' (auto)' : ''}
                </button>
                <div className="vb-bilan">
                  <strong>
                    {valeurLisible(i.valeur)} <Tendance valeur={i.tendance} />
                  </strong>
                  <span>
                    Cible <b>{cibleLisible(i.cible)}</b>
                  </span>
                  <span>{LIBELLES_ETAT[i.etat]}</span>
                </div>
              </div>
            ))}
            {vueActive === 'objectif' && o.indicateurs.some((i) => garde(i) && (i.source || i.historique)) && (
              <details>
                <summary>Sources et relevés</summary>
                {o.indicateurs
                  .filter((i) => garde(i) && (i.source || i.historique))
                  .map((i) => (
                    <div key={i.id}>
                      <Text size="sm">{i.nom}</Text>
                      <SourceIndicateur indicateur={i} />
                    </div>
                  ))}
              </details>
            )}
          </article>
        );
      })}
    </div>
  );
  const tableauIndicateurs = (o: ObjectifPilotage) => {
    const lignes = o.indicateurs.filter(garde);
    if (!lignes.length)
      return (
        <Text size="sm" className="objectifs-vide">
          {o.indicateurs.length ? 'Aucun indicateur pour ce filtre.' : 'Aucun indicateur.'}
        </Text>
      );
    return (
      <div className="objectifs-table-indicateurs">
        <DataTable label={`Indicateurs de l’objectif ${o.id}`}>
          <Table>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>
                  <EnteteColonne type="indicateur" libelle="Indicateur" />
                </Table.Th>
                <Table.Th className="objectifs-colonne-donnee objectifs-colonne-cible">
                  <EnteteColonne type="cible" libelle="Cible à atteindre" />
                </Table.Th>
                <Table.Th className="objectifs-colonne-donnee">
                  <EnteteColonne type="mesure" libelle="Valeur mesurée" />
                </Table.Th>
                <Table.Th className="objectifs-colonne-donnee">
                  <EnteteColonne type="etat" libelle="État" />
                </Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {lignes.map((i) => (
                <Table.Tr
                  key={i.id}
                  data-etat={i.etat}
                  {...ficheCliquable(() => ouvrirIndicateur(i.id), `Afficher l’indicateur ${i.id}`)}
                >
                  <Table.Td data-label="Indicateur" className="objectifs-cellule-nom">
                    <Button
                      variant="subtle"
                      size="compact-sm"
                      className="objectifs-ouvrir"
                      aria-label={`Ouvrir l’indicateur ${i.id}`}
                      onClick={() => ouvrirIndicateur(i.id)}
                    >
                      <span className="objectifs-code">{i.id}</span>
                      <span>{i.nom}</span>
                    </Button>
                    {i.calcule && (
                      <Badge size="sm" variant="light" className="objectifs-marque">
                        calculé
                      </Badge>
                    )}
                    {i.categorie === 'satisfaction' && (
                      <Badge size="sm" variant="light" color="encre" className="objectifs-marque">
                        satisfaction client
                      </Badge>
                    )}
                  </Table.Td>
                  <Table.Td data-label="Cible" className="objectifs-cellule-donnee">
                    <CibleIndicateur indicateur={i} />
                  </Table.Td>
                  <Table.Td data-label="Valeur mesurée" className="objectifs-cellule-donnee">
                    <MesureIndicateur indicateur={i} />
                  </Table.Td>
                  <Table.Td data-label="État" className="objectifs-cellule-donnee objectifs-cellule-etat">
                    <EtatIndicateurBloc etat={i.etat} />
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </DataTable>
      </div>
    );
  };
  const blocObjectif = (o: ObjectifPilotage) => (
    <Stack key={o.id} gap="sm" className="objectifs-bloc" role="group" aria-label={`Objectif ${o.id}`}>
      <div className="objectifs-entete">
        <div className="objectifs-identite">
          <Button
            variant="subtle"
            size="compact-sm"
            className="objectifs-ouvrir objectifs-titre"
            aria-label={`Ouvrir l’objectif ${o.id}`}
            onClick={() => ouvrirObjectif(o.id)}
          >
            <span className="objectifs-code">{o.id}</span>
            <span>{o.nom}</span>
          </Button>
          <dl className="objectifs-meta">
            <div>
              <dt>Responsable</dt>
              <dd>{o.responsable || 'à définir'}</dd>
            </div>
            <div>
              <dt>Échéance</dt>
              <dd>{jour(o.echeance)}</dd>
            </div>
          </dl>
        </div>
        <div className="objectifs-avancement" data-etat={pireEtat(o.indicateurs) ?? 'na'}>
          <NeonAnneau
            titre={`Indicateurs atteints de l’objectif ${o.id}`}
            valeur={o.atteints}
            total={o.indicateurs.length}
            centre={o.indicateurs.length ? `${o.atteints}/${o.indicateurs.length}` : '—'}
            detail="atteints"
          />
        </div>
      </div>
      {tableauIndicateurs(o)}
    </Stack>
  );

  return (
    <Stack className="objectifs-module">
      <Group justify="space-between" className="objectifs-commandes">
        <Explication libelle="À propos des objectifs et indicateurs" size="sm" enTete>
          Processus, objectifs de sécurité et indicateurs associés. Les indicateurs marqués « calculé » sont alimentés
          par les autres modules. Aucune valeur n’est estimée.
          {verre &&
            ' La barre indique la part des indicateurs atteints sur l’ensemble de l’objectif, même en cas de filtre. Les flèches montrent la variation depuis la mesure précédente. L’état dépend du seuil et de son opérateur.'}
        </Explication>
      </Group>
      <ErrorAlert error={erreur ?? q.error} />
      {synthese && (
        <section className="objectifs-synthese" aria-label="Synthèse des indicateurs">
          <Card withBorder className="objectifs-kpi" data-etat="ok">
            <div className="objectifs-kpi-texte">
              <span className="objectifs-repere">Résultats mesurés</span>
              <h3>Indicateurs atteints</h3>
              <p className="objectifs-kpi-nombre">
                <strong>
                  {synthese.atteints}
                  <small> / {synthese.total}</small>
                </strong>
                <span>indicateurs atteints</span>
              </p>
              <small>Seuils respectés selon leur cible</small>
            </div>
            <NeonAnneau titre="Indicateurs atteints" valeur={synthese.atteints} total={synthese.total} />
          </Card>
          <Card withBorder className="objectifs-kpi" data-etat="ko">
            <div className="objectifs-kpi-texte">
              <span className="objectifs-repere">Résultats à suivre</span>
              <h3>Non atteints</h3>
              <p className="objectifs-kpi-nombre">
                <strong>
                  {synthese.nonAtteints}
                  <small> / {synthese.total}</small>
                </strong>
                <span>non atteints</span>
              </p>
              <small>Écart entre la mesure et la cible</small>
            </div>
            <span className="objectifs-kpi-icone">
              <Avertissement />
            </span>
            <div className="objectifs-kpi-pied">
              <Progress
                value={synthese.total ? (synthese.nonAtteints * 100) / synthese.total : 0}
                aria-label={`${pluriel(synthese.nonAtteints, 'indicateur non atteint', 'indicateurs non atteints')} sur ${synthese.total}`}
              />
            </div>
          </Card>
          <Card withBorder className="objectifs-kpi" data-etat="na">
            <div className="objectifs-kpi-texte">
              <span className="objectifs-repere">Mesure et définition</span>
              <h3>À mesurer ou définir</h3>
              <p className="objectifs-kpi-nombre">
                <strong>{synthese.nonMesures}</strong>
                <span>
                  {accord(synthese.nonMesures, 'non mesuré ou cible à définir', 'non mesurés ou cible à définir')}
                </span>
              </p>
              <small>À compléter pour évaluer le résultat</small>
            </div>
            <span className="objectifs-kpi-icone">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M4 20h17M6 16V9m6 7V3m6 13V6" />
              </svg>
            </span>
          </Card>
        </section>
      )}
      {donnees && !objectifs.length && !rProcessus.length && <Text>Aucun processus ni objectif enregistré.</Text>}
      {donnees && (
        <section className="objectifs-registre" aria-label="Suivi des objectifs et de leurs indicateurs">
          <header className="objectifs-registre-entete">
            <div>
              <span className="objectifs-repere">Suivi des résultats</span>
              <h2>Les objectifs et leurs indicateurs</h2>
            </div>
          </header>
          {/* 7.6.1 (demande du RSSI du 23/11/2026) : chaque vue est un onglet de la page (rubriques de la destination
              « Objectifs et indicateurs », vue compacte par défaut) ; plus de seconde rangée d'onglets ici. */}
          <Tabs className="objectifs-vues" value={vueActive} keepMounted={false}>
            <div className="objectifs-outils">
              <Group
                gap="2xs"
                className="objectifs-filtres-rapides"
                role="group"
                aria-label="Filtrer les indicateurs par état"
              >
                {FILTRES_ETAT.map(([cle, libelle]) => (
                  <Button
                    key={cle}
                    variant="subtle"
                    size="compact-xs"
                    data-etat={cle}
                    aria-pressed={etat === cle}
                    onClick={() => setEtat(cle)}
                  >
                    {cle !== 'all' && <span className="objectifs-point" aria-hidden="true" />}
                    {libelle}
                    <span className="objectifs-filtre-nombre">{comptes[cle]}</span>
                  </Button>
                ))}
              </Group>
              <Group gap="xs" className="objectifs-outils-droite">
                {/* Boîte d'outils commune (7.3.0) : l'état se choisit aussi dans les filtres avancés ; les vues restent
                    des onglets (panneaux associés) et les filtres rapides restent visibles. Les ajouts sont au bout de
                    la barre (décision du RSSI du 08/12/2026, « Au bout de la barre ») ; la légende des états est passée
                    en pied de tableau, où elle ne ressemble plus aux filtres (critique Verre, constat F69, 11/12/2026). */}
                <BoiteOutils
                  label="Outils des indicateurs"
                  ajout={
                    modifiable &&
                    (verre ? (
                      <Menu position="bottom-end">
                        <Menu.Target>
                          <Button>+ Ajouter</Button>
                        </Menu.Target>
                        <Menu.Dropdown>
                          <Menu.Item onClick={() => ajouter('objectives')}>Ajouter un objectif</Menu.Item>
                          <Menu.Item onClick={() => ajouter('indicators')} disabled={!rObjectifs.length}>
                            Ajouter un indicateur
                          </Menu.Item>
                          <Menu.Item onClick={() => ajouter('processes')}>Ajouter un processus</Menu.Item>
                        </Menu.Dropdown>
                      </Menu>
                    ) : (
                      <>
                        <Button variant="default" onClick={() => ajouter('processes')}>
                          Ajouter un processus
                        </Button>
                        <Button variant="default" onClick={() => ajouter('objectives')}>
                          Ajouter un objectif
                        </Button>
                        <Button onClick={() => ajouter('indicators')} disabled={!rObjectifs.length}>
                          Ajouter un indicateur
                        </Button>
                      </>
                    ))
                  }
                  filtres={
                    verre
                      ? undefined
                      : {
                          actifs: etat === 'all' ? 0 : 1,
                          onReinitialiser: () => setEtat('all'),
                          contenu: (
                            <Tabs value={etat} onChange={(v) => setEtat(v ?? 'all')} variant="pills">
                              <Tabs.List>
                                {FILTRES_ETAT.map(([v, l]) => (
                                  <Tabs.Tab key={v} value={v}>
                                    {l}
                                  </Tabs.Tab>
                                ))}
                              </Tabs.List>
                            </Tabs>
                          ),
                        }
                  }
                />
              </Group>
            </div>
            <Tabs.Panel value="boites">
              <Stack>
                {!verre && (
                  <Text size="sm" className="objectifs-explication">
                    Une boîte par processus (ISO 9001:2015, 4.4.1 c et 9.1.1) : indicateurs liés par leurs objectifs ou
                    directement, avec leur état, puis ce qui est rattaché au processus dans le registre commun. Ces
                    chiffres aident le pilotage ; ils ne constituent pas un taux de conformité.
                  </Text>
                )}
                <ErrorAlert error={boites.error} />
                <div
                  className="grc-dashboard-grid boites-pilotage"
                  tabIndex={0}
                  role="region"
                  aria-label="Pilotage par processus"
                >
                  {rProcessus.map((p) => {
                    const id = texte(p.id);
                    const mesObjectifs = objectifs.filter((o) => o.processus.includes(id));
                    const directs = rIndicateurs.filter(
                      (i) => Array.isArray(i.processes) && (i.processes as unknown[]).includes(id),
                    );
                    const parObjectif = mesObjectifs.flatMap((o) => o.indicateurs);
                    const tous = [
                      ...parObjectif,
                      ...objectifs
                        .flatMap((o) => o.indicateurs)
                        .filter(
                          (i) => directs.some((d) => texte(d.id) === i.id) && !parObjectif.some((x) => x.id === i.id),
                        ),
                    ].filter(garde);
                    if (verre && etat !== 'all' && !tous.length) return null;
                    const pire = pireEtat(tous);
                    const b = boites.data?.find((x) => x.ref === `legacy:processes:${id}`);
                    const chiffres: [string, string, string?][] = [
                      [
                        'Actions ouvertes',
                        String(b?.actionsOuvertes ?? '–'),
                        b?.actionsEnRetard ? `dont ${b.actionsEnRetard} en retard` : undefined,
                      ],
                      ['Risques liés', String(b?.risques ?? '–')],
                      ['Séries récurrentes', String(b?.series ?? '–')],
                      ['Prochaine échéance', b?.prochaineEcheance ? jour(b.prochaineEcheance) : '–'],
                    ];
                    return (
                      <Card
                        key={id}
                        withBorder
                        aria-label={`Boîte du processus ${id}`}
                        className="boite-pilotage objectifs-boite"
                        data-etat={pire}
                      >
                        <Stack gap="sm">
                          <Group justify="space-between" wrap="nowrap" align="flex-start">
                            <div>
                              <Anchor
                                component="button"
                                type="button"
                                className="texte-appuye objectifs-boite-titre"
                                aria-label={`Ouvrir le processus ${id}`}
                                onClick={() => setOuvert({ type: 'processus', id })}
                              >
                                {id} · {texte(p.name)}
                              </Anchor>
                              <Text size="sm" className="objectifs-boite-pilote">
                                Pilote : {texte(p.owner) || 'à définir'}
                              </Text>
                            </div>
                            {pire && <EtatObjectifs etat={pire} />}
                          </Group>
                          {tous.length ? (
                            <ul className="boite-indicateurs" aria-label={`Indicateurs du processus ${id}`}>
                              {tous.map((i) => (
                                <li key={i.id} data-etat={i.etat}>
                                  <Anchor
                                    className="texte-fort"
                                    component="button"
                                    type="button"
                                    size="sm"
                                    aria-label={`Ouvrir l’indicateur ${i.id}`}
                                    onClick={() => ouvrirIndicateur(i.id)}
                                  >
                                    {i.nom}
                                  </Anchor>
                                  <Group justify="space-between" gap="xs" wrap="nowrap" align="center">
                                    <Text size="sm" className="objectifs-boite-valeur">
                                      <strong className="objectifs-valeur" data-etat={i.etat}>
                                        {i.valeur}
                                      </strong>{' '}
                                      <Tendance valeur={i.tendance} />{' '}
                                      <span className="objectifs-boite-cible">cible {i.cible || '–'}</span>
                                    </Text>
                                    <EtatObjectifs etat={i.etat} />
                                  </Group>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <Text size="sm" className="objectifs-vide">
                              Aucun indicateur pour ce processus.
                            </Text>
                          )}
                          <dl className="boite-chiffres" aria-label={`Registre du processus ${id}`}>
                            {chiffres.map(([libelle, valeur, detail]) => (
                              <div key={libelle}>
                                <dt>{libelle}</dt>
                                <dd>
                                  {valeur}
                                  {detail && <span className="boite-chiffres-detail"> {detail}</span>}
                                </dd>
                              </div>
                            ))}
                          </dl>
                        </Stack>
                      </Card>
                    );
                  })}
                </div>
                {!rProcessus.length && (
                  <Text>Aucun processus : ajoutez-en un pour constituer sa boîte de pilotage.</Text>
                )}
              </Stack>
            </Tabs.Panel>
            <Tabs.Panel value="processus">
              {verre ? (
                <>
                  <ErrorAlert error={boites.error} />
                  <div className="vb-familles">
                    {parProcessus?.familles.map((f) => {
                      const groupes = [
                        ...f.avecObjectif,
                        ...f.sansObjectif.map((p) => ({
                          ...p,
                          objectifs: [],
                          pilote: texte(ligne(rProcessus, p.id)?.owner),
                        })),
                      ]
                        .map((p) => {
                          const directs = objectifs
                            .filter((o) => !o.processus.includes(p.id))
                            .flatMap((o) => o.indicateurs)
                            .filter((i) => {
                              const ids = ligne(rIndicateurs, i.id)?.processes;
                              return garde(i) && Array.isArray(ids) && ids.includes(p.id);
                            });
                          const bilan = boites.data?.find((b) => b.ref === `legacy:processes:${p.id}`);
                          return { p, directs, bilan };
                        })
                        .filter(({ p, directs }) => etat === 'all' || p.objectifs.some(correspond) || directs.length);
                      if (!groupes.length) return null;
                      const sections = groupes.map(({ p, directs, bilan }) => (
                        <section key={p.id}>
                          <button
                            type="button"
                            className="vb-titre"
                            onClick={() => setOuvert({ type: 'processus', id: p.id })}
                          >
                            {p.id} · {p.nom}
                            <span>
                              {p.pilote || 'Pilote à définir'} ·{' '}
                              {p.objectifs.length ? pluriel(p.objectifs.length, 'objectif') : 'Sans objectif'}
                            </span>
                          </button>
                          <div className="vb-contenu-processus">
                            {p.objectifs.some(correspond) && dalles(p.objectifs)}
                            {directs.map((i) => (
                              <button
                                key={i.id}
                                type="button"
                                className="vb-direct"
                                data-resultat={i.etat}
                                onClick={() => ouvrirIndicateur(i.id)}
                              >
                                {i.nom} · {valeurLisible(i.valeur)} · Cible {cibleLisible(i.cible)} ·{' '}
                                {LIBELLES_ETAT[i.etat]}
                              </button>
                            ))}
                          </div>
                          {bilan && (
                            <details className="vb-registre">
                              <summary>
                                Suivi du processus{' '}
                                {!!bilan.actionsEnRetard && <span> · {bilan.actionsEnRetard} en retard</span>}
                              </summary>
                              <dl>
                                <div>
                                  <dt>Actions ouvertes</dt>
                                  <dd>{bilan.actionsOuvertes ?? '–'}</dd>
                                </div>
                                <div>
                                  <dt>Risques liés</dt>
                                  <dd>{bilan.risques ?? '–'}</dd>
                                </div>
                                <div>
                                  <dt>Séries récurrentes</dt>
                                  <dd>{bilan.series ?? '–'}</dd>
                                </div>
                                <div>
                                  <dt>Prochaine échéance</dt>
                                  <dd>{bilan.prochaineEcheance ? jour(bilan.prochaineEcheance) : '–'}</dd>
                                </div>
                              </dl>
                            </details>
                          )}
                        </section>
                      ));
                      return (
                        <section className="vb-famille" key={f.famille}>
                          <h3>{f.famille === 'Autres' ? 'Processus non classés' : f.famille}</h3>
                          {sections[0]}
                          {sections.length > 1 && <div className="vb-suite">{sections.slice(1)}</div>}
                        </section>
                      );
                    })}
                    {parProcessus?.sansProcessus.some(correspond) && (
                      <section className="vb-famille">
                        <h3>Objectifs sans processus</h3>
                        {dalles(parProcessus.sansProcessus)}
                      </section>
                    )}
                  </div>
                </>
              ) : (
                <Stack>
                  {parProcessus?.familles.map((f) => (
                    <Stack key={f.famille} gap="xs">
                      <Text className="texte-titre objectifs-famille">
                        {f.famille === 'Autres' ? 'Processus non classés' : `Processus de ${f.famille.toLowerCase()}`}
                      </Text>
                      {f.avecObjectif.map((p) => (
                        <Card key={p.id} withBorder className="objectifs-processus">
                          <Stack gap="xs">
                            <Group gap="xs" className="objectifs-processus-entete">
                              <Button
                                variant="subtle"
                                size="compact-sm"
                                className="objectifs-ouvrir"
                                aria-label={`Ouvrir le processus ${p.id}`}
                                onClick={() => setOuvert({ type: 'processus', id: p.id })}
                              >
                                <span className="objectifs-code">{p.id}</span>
                              </Button>
                              <Text className="texte-titre objectifs-processus-nom">{p.nom}</Text>
                            </Group>
                            <Text size="sm" className="objectifs-processus-meta">
                              Pilote : {p.pilote || 'à définir'} · {pluriel(p.objectifs.length, 'objectif')} ·{' '}
                              {pluriel(p.atteints, 'atteint')}, {pluriel(p.nonAtteints, 'non atteint', 'non atteints')},{' '}
                              {p.aMesurer} à mesurer ou définir
                            </Text>
                            {p.objectifs.map(blocObjectif)}
                          </Stack>
                        </Card>
                      ))}
                      {!!f.sansObjectif.length && (
                        <Group gap="xs" className="objectifs-sans-objectif">
                          <Text size="sm">Sans objectif de sécurité rattaché :</Text>
                          {f.sansObjectif.map((p) => (
                            <Button
                              key={p.id}
                              size="compact-sm"
                              variant="default"
                              onClick={() => setOuvert({ type: 'processus', id: p.id })}
                            >
                              {p.id} {p.nom}
                            </Button>
                          ))}
                        </Group>
                      )}
                    </Stack>
                  ))}
                  {!!parProcessus?.sansProcessus.length && (
                    <Card withBorder className="objectifs-processus">
                      <Stack gap="xs">
                        <Text className="texte-titre objectifs-processus-nom">Objectifs sans processus</Text>
                        {parProcessus.sansProcessus.map(blocObjectif)}
                      </Stack>
                    </Card>
                  )}
                </Stack>
              )}
            </Tabs.Panel>
            <Tabs.Panel value="objectif">
              {verre ? (
                dalles(objectifs)
              ) : (
                <Stack>
                  {objectifs.map((o) => {
                    const brut = ligne(rObjectifs, o.id);
                    const enjeux = Array.isArray(brut?.enjeux) ? (brut.enjeux as unknown[]).map(texte) : [];
                    return (
                      <Card key={o.id} withBorder className="objectifs-carte">
                        <Stack gap="xs">
                          {blocObjectif(o)}
                          {!!enjeux.length && (
                            <details className="objectifs-enjeux">
                              <summary>Enjeux associés ({enjeux.length})</summary>
                              <ul>
                                {enjeux.map((e) => (
                                  <li key={e}>{e}</li>
                                ))}
                              </ul>
                            </details>
                          )}
                        </Stack>
                      </Card>
                    );
                  })}
                  {!objectifs.length && <Text>Aucun objectif.</Text>}
                </Stack>
              )}
            </Tabs.Panel>
            <Tabs.Panel value="compacte">
              <div className="objectifs-table-compacte">
                <DataTable label="Objectifs, vue compacte">
                  <Table>
                    <Table.Thead>
                      <Table.Tr>
                        <Table.Th>
                          <EnteteColonne type="indicateur" libelle="Indicateur" />
                        </Table.Th>
                        <Table.Th className="objectifs-colonne-donnee objectifs-colonne-cible">
                          <EnteteColonne type="cible" libelle="Cible à atteindre" />
                        </Table.Th>
                        <Table.Th className="objectifs-colonne-donnee">
                          <EnteteColonne type="mesure" libelle="Valeur mesurée" />
                        </Table.Th>
                        <Table.Th className="objectifs-colonne-donnee objectifs-colonne-etat">
                          <EnteteColonne type="etat" libelle="État" />
                        </Table.Th>
                        {!sourceVide && (
                          <Table.Th className="objectifs-colonne-source">
                            <EnteteColonne type="source" libelle="Relevé / source" />
                          </Table.Th>
                        )}
                      </Table.Tr>
                    </Table.Thead>
                    {objectifs.map((o) => {
                      const visibles = o.indicateurs.filter(garde);
                      return (
                        <Table.Tbody key={o.id}>
                          <Table.Tr
                            className="objectifs-compact-groupe"
                            {...ficheCliquable(() => ouvrirObjectif(o.id), `Afficher l’objectif ${o.id}`)}
                          >
                            <Table.Th colSpan={sourceVide ? 4 : 5} scope="rowgroup">
                              <div className="objectifs-compact-entete">
                                <div>
                                  <Button
                                    variant="subtle"
                                    size="compact-sm"
                                    aria-label={`Ouvrir l’objectif ${o.id}`}
                                    onClick={() => ouvrirObjectif(o.id)}
                                  >
                                    <span className="objectifs-code">{o.id}</span>
                                    <span>{o.nom}</span>
                                  </Button>
                                  <div className="objectifs-compact-meta">
                                    <span title={o.processus.length ? o.processus.join(', ') : undefined}>
                                      Processus : {o.processus.map(nomProcessus).join(', ') || 'non renseigné'}
                                    </span>
                                    <span>Responsable : {o.responsable || 'non renseigné'}</span>
                                    <span>Échéance : {jour(o.echeance)}</span>
                                    {!visibles.length && (
                                      <span>
                                        {o.indicateurs.length ? 'Aucun indicateur pour ce filtre' : 'Aucun indicateur'}
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <div className="objectifs-compact-avancement">
                                  <Progress
                                    value={o.indicateurs.length ? (o.atteints * 100) / o.indicateurs.length : 0}
                                    aria-label={`${pluriel(o.atteints, 'indicateur atteint', 'indicateurs atteints')} sur ${o.indicateurs.length}`}
                                  />
                                  <span>
                                    {o.atteints}/{o.indicateurs.length} atteints
                                  </span>
                                </div>
                              </div>
                            </Table.Th>
                          </Table.Tr>
                          {visibles.map((i) => (
                            <Table.Tr
                              key={i.id}
                              data-etat={i.etat}
                              {...ficheCliquable(() => ouvrirIndicateur(i.id), `Afficher l’indicateur ${i.id}`)}
                            >
                              <Table.Td data-label="Indicateur" className="objectifs-cellule-nom">
                                <Button
                                  variant="subtle"
                                  size="compact-sm"
                                  aria-label={`Ouvrir l’indicateur ${i.id}`}
                                  onClick={() => ouvrirIndicateur(i.id)}
                                >
                                  <span className="objectifs-code">{i.id.replace('INDOBJ', '')}</span>
                                  <span>
                                    {i.nom}
                                    {i.calcule ? ' (auto)' : ''}
                                  </span>
                                </Button>
                              </Table.Td>
                              <Table.Td data-label="Cible" className="objectifs-cellule-donnee">
                                <CibleIndicateur indicateur={i} compacte />
                              </Table.Td>
                              <Table.Td data-label="Valeur mesurée" className="objectifs-cellule-donnee">
                                <MesureIndicateur indicateur={i} compacte />
                              </Table.Td>
                              <Table.Td data-label="État" className="objectifs-cellule-donnee objectifs-cellule-etat">
                                <EtatIndicateurBloc etat={i.etat} compacte />
                              </Table.Td>
                              {!sourceVide && (
                                <Table.Td data-label="Relevé / source" className="objectifs-cellule-source">
                                  <SourceIndicateur indicateur={i} />
                                </Table.Td>
                              )}
                            </Table.Tr>
                          ))}
                        </Table.Tbody>
                      );
                    })}
                  </Table>
                </DataTable>
              </div>
            </Tabs.Panel>
          </Tabs>
          {verre && etat !== 'all' && !objectifs.some(correspond) && (
            <Group justify="center" role="status">
              Aucun indicateur pour ce filtre.
              <Button variant="subtle" onClick={() => setEtat('all')}>
                Tous les indicateurs
              </Button>
            </Group>
          )}
          {verre && etat === 'all' && !objectifs.length && (vue === 'objectif' || vue === 'compacte') && (
            <Text ta="center">Aucun objectif dans ce périmètre.</Text>
          )}
          {!verre && (
            <div className="objectifs-legende">
              <p className="objectifs-legende-etats">
                <span>États :</span>
                {(Object.keys(LIBELLES_ETAT) as EtatIndicateur[]).map((k) => (
                  <span key={k} className="objectifs-legende-etat" data-etat={k}>
                    <span className="objectifs-point" aria-hidden="true" />
                    {LIBELLES_ETAT[k]}
                  </span>
                ))}
              </p>
              <p>
                Flèches : évolution de la valeur depuis la mesure précédente · Couleur de la valeur et état :
                comparaison à la cible selon son opérateur (≥, ≤ ou =).
              </p>
            </div>
          )}
        </section>
      )}
      {ouvert?.type === 'processus' && ligne(rProcessus, ouvert.id) && (
        <FicheProcessus
          key={ouvert.id}
          smsi={smsi}
          processus={ligne(rProcessus, ouvert.id)!}
          objectifs={rObjectifs}
          indicateurs={rIndicateurs}
          modifiable={modifiable}
          onClose={() => setOuvert(null)}
        />
      )}
      {ouvert?.type === 'objectif' && ligne(rObjectifs, ouvert.id) && (
        <FicheObjectif
          key={ouvert.id}
          smsi={smsi}
          objectif={ligne(rObjectifs, ouvert.id)!}
          enjeuxConnus={rObjectifs.flatMap((o) => (Array.isArray(o.enjeux) ? o.enjeux.map(texte) : []))}
          processus={rProcessus}
          indicateurs={rIndicateurs}
          modifiable={modifiable}
          onClose={() => setOuvert(null)}
          onOpenIndicateur={ouvrirIndicateur}
        />
      )}
      {ouvert?.type === 'indicateur' && ligne(rIndicateurs, ouvert.id) && donnees && (
        <FicheIndicateur
          key={ouvert.id}
          smsi={smsi}
          indicateur={ligne(rIndicateurs, ouvert.id)!}
          objectifs={rObjectifs}
          processus={rProcessus}
          modifiable={modifiable}
          onClose={() => setOuvert(null)}
          synthese={objectifs.flatMap((o) => o.indicateurs).find((x) => x.id === ouvert.id)}
          automatique={(() => {
            const i = ligne(rIndicateurs, ouvert.id)!;
            const fait = objectifs.flatMap((o) => o.indicateurs).find((x) => x.id === ouvert.id);
            return i.calc && i.auto !== false && fait
              ? `${fait.valeur} (${fait.source})`
              : valeurIndicateur(i, donnees).calcule
                ? 'oui'
                : null;
          })()}
        />
      )}
    </Stack>
  );
}
