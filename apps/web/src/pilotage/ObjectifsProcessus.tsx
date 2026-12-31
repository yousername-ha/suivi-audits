/* Objectifs, indicateurs et processus du SMSI : interface de l'outil de suivi historique reprise dans le Pilotage
   (vues « Par processus », « Par objectif », « Vue compacte » et « Boîtes de pilotage », ajout, fiches, mesures, tendance,
   source de la valeur). Les états sont calculés par les fonctions partagées testées en parité
   (packages/shared/src/tableau-de-bord.ts) ; les indicateurs « calculés » sont alimentés par les autres modules, aucune
   valeur n'est estimée. Présentation « compact Studio » (refonte Neon, lot 3) : cible violette, valeur mesurée et état en
   blocs colorés, « Non atteint » signalé par un pictogramme et un halo animé, flèches d'évolution animées ; la flèche décrit
   la variation de la valeur, l'état sa comparaison à la cible selon l'opérateur (objectifs-presentation.ts). */
import { Button, Card, Group, Menu, Progress, Stack, Tabs, Text } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import {
  indicateursSynthese,
  objectifsParProcessus,
  objectifsPilotage,
  valeurIndicateur,
  type IndicateurObjectif,
  type ObjectifPilotage,
  pluriel,
  accord,
} from '@suivi/shared';
import { NeonAnneau } from '@suivi/ui';
import { get } from '../api';
import { BoiteOutils } from '../components/BarreOutils';
import { ErrorAlert } from '../components/common';
import { Explication } from '../components/Explication';
import { notifications } from '@mantine/notifications';

import { useCan } from '../session';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { FicheIndicateur, FicheObjectif, FicheProcessus, texte, useEcriture, type Ligne } from './FichesObjectifs';
import { etatDePerimetre } from './perimetre-etat';
import {
  cibleLisible,
  compterParEtat,
  FILTRES_ETAT,
  jour,
  LIBELLES_ETAT,
  LIBELLES_TENDANCE,
  sensTendance,
  valeurLisible,
} from './objectifs-presentation';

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

export function ObjectifsProcessus({ smsi, vue = 'processus' }: { smsi: string; vue?: Vue }) {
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
  const vueActive = vue === 'boites' || vue === 'processus' ? 'processus' : 'objectif';
  const boites = useQuery({
    queryKey: ['grc', smsi, 'legacy-objectifs', 'boites'],
    queryFn: () => get<Boite[]>(`/api/grc/${smsi}/pilotage/boites`),
    enabled: vueActive === 'processus',
  });
  const donnees = q.data;

  const objectifs = donnees ? objectifsPilotage(donnees) : [];
  const parProcessus = donnees ? objectifsParProcessus(donnees) : null;
  const synthese = donnees ? indicateursSynthese(donnees) : null;
  const rProcessus = rows(donnees?.processes),
    rObjectifs = rows(donnees?.objectives),
    rIndicateurs = rows(donnees?.indicators);
  const ligne = (liste: Ligne[], id: string) => liste.find((x) => texte(x.id) === id);
  // Critique Verre, constat F35 (11/12/2026) : processus nommés (code en info-bulle).
  const nomProcessus = (code: string) => texte(ligne(rProcessus, code)?.name) || code;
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

  return (
    <Stack className="objectifs-module">
      <Group justify="space-between" className="objectifs-commandes">
        <Explication libelle="À propos des objectifs et indicateurs" enTete>
          Processus, objectifs de sécurité et indicateurs associés. Les indicateurs marqués « calculé » sont alimentés
          par les autres modules. Aucune valeur n’est estimée.
          {
            ' La barre indique la part des indicateurs atteints sur l’ensemble de l’objectif, même en cas de filtre. Les flèches montrent la variation depuis la mesure précédente. L’état dépend du seuil et de son opérateur.'
          }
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
                {/* Boîte d'outils commune (7.3.0) : les vues restent des onglets (panneaux associés) et les filtres
                    rapides restent visibles. Les ajouts sont au bout de
                    la barre (décision du RSSI du 08/12/2026, « Au bout de la barre ») ; la légende des états est passée
                    en pied de tableau, où elle ne ressemble plus aux filtres (critique Verre, constat F69, 11/12/2026). */}
                <BoiteOutils
                  label="Outils des indicateurs"
                  ajout={
                    modifiable && (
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
                    )
                  }
                />
              </Group>
            </div>
            <Tabs.Panel value="processus">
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
            </Tabs.Panel>
            <Tabs.Panel value="objectif">{dalles(objectifs)}</Tabs.Panel>
          </Tabs>
          {etat !== 'all' && !objectifs.some(correspond) && (
            <Group justify="center" role="status">
              Aucun indicateur pour ce filtre.
              <Button variant="subtle" onClick={() => setEtat('all')}>
                Tous les indicateurs
              </Button>
            </Group>
          )}
          {etat === 'all' && !objectifs.length && (vue === 'objectif' || vue === 'compacte') && (
            <Text ta="center">Aucun objectif dans ce périmètre.</Text>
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
