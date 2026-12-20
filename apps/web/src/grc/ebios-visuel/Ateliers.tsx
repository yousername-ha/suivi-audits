import { useState, type ReactNode } from 'react';
import { Button, Alert } from '@mantine/core';
import {
  etapesModeOperatoire,
  EBIOS_ATELIERS,
  GRC_LIBELLES_AJOUT,
  PHASES_MODE_OPERATOIRE,
  jourFr,
  libelleOptionTraitement,
  type GrcKind,
  type GrcObject,
} from '@suivi/shared';
import type { usePertinence } from '../../config-grc/Pertinence';
import type { VueEtude, ObjetEtude } from '../Ebios';
import { construireChemins, lignes } from './modele';
import type { EtatEtude } from '../gestion-risques';

const questions = [
  'Que protège-t-on ?',
  'Qui pourrait agir et pourquoi ?',
  'Par quel chemin ?',
  'Comment le risque se matérialise-t-il ?',
  'Comment maîtriser les risques ?',
];
const txt = (v: unknown) => (typeof v === 'string' ? v : '');
const rang = (v: unknown, prefixe = '') => (typeof v === 'number' ? prefixe + v : '—');
const ref = (o: ObjetEtude) => 'object:' + o.id;
const titres: Partial<Record<GrcKind, string>> = {
  business_asset: 'Valeurs métier',
  support_asset: 'Biens supports',
  feared_event: 'Événements redoutés',
  risk_source: 'Sources de risque',
  sr_ov: 'Objectifs visés',
  ecosystem_party: 'Parties prenantes',
  strategic_scenario: 'Scénarios stratégiques',
  operational_scenario: 'Modes opératoires',
  risk: 'Registre des risques',
  treatment: 'Plan de traitement',
};

export function Parcours({
  etat,
  actif,
  choisir,
}: {
  etat?: EtatEtude;
  actif?: string;
  choisir: (id: string) => void;
}) {
  return (
    <nav className="em-parcours" aria-label="Ateliers de l’étude">
      {EBIOS_ATELIERS.map((a, i) => {
        const etape = etat?.ateliers.find((e) => e.id === a.id);
        const valide = etape?.etat === 'valide' && !etape.modifie;
        return (
          <button
            type="button"
            key={a.id}
            onClick={() => choisir(a.id)}
            aria-current={actif === a.id ? 'step' : undefined}
            data-fini={valide}
          >
            <span>{i + 1}</span>
            <div>
              <strong>{a.court}</strong>
              <small>
                {etape?.modifie
                  ? 'À revoir'
                  : valide
                    ? '✓ Validé'
                    : etape?.etat === 'courant'
                      ? 'En cours'
                      : etat
                        ? 'À venir'
                        : 'Ouvrir'}
              </small>
            </div>
          </button>
        );
      })}
    </nav>
  );
}

export function TuileEtude({
  etude,
  etat,
  ouvrir,
  fiche,
}: {
  etude: GrcObject;
  etat?: EtatEtude;
  ouvrir: (atelier: string) => void;
  fiche: () => void;
}) {
  return (
    <article className="em-carte">
      <header>
        <div>
          <button className="em-titre" onClick={() => ouvrir('a' + (etat ? (etat.courant ?? 5) : 1))}>
            {etude.name}
          </button>
          <p>{txt(etude.data.objective) || txt(etude.data.scope)}</p>
        </div>
        <div className="em-actions">
          <button onClick={fiche}>Fiche de l’étude</button>
          <Button onClick={() => ouvrir('a' + (etat ? (etat.courant ?? 5) : 1))}>
            {etat?.terminee ? 'Consulter' : etat?.courant ? 'Reprendre l’atelier ' + etat.courant : 'Ouvrir'}
          </Button>
        </div>
      </header>
      <Parcours etat={etat} choisir={ouvrir} />
      <footer>
        <span>
          {etude.data.reviewAt ? 'Prochaine revue le ' + jourFr(txt(etude.data.reviewAt)) : 'Revue à planifier'}
        </span>
        {etat && (
          <span>
            {etat.scenariosStrategiques} scénarios stratégiques · {etat.scenariosOperationnels} opérationnels ·{' '}
            {etat.risques} risques
          </span>
        )}
      </footer>
    </article>
  );
}

type Commandes = {
  ouvrir: (id: string) => void;
  ajouter?: (k: GrcKind, initial?: Record<string, unknown>) => void;
  risque?: (o: ObjetEtude) => void;
  valider?: () => void;
  relire: (o: ObjetEtude) => void;
  bibliotheque: () => void;
  fiche: () => void;
  retour: () => void;
  choisir: (atelier: string) => void;
};
export function Ateliers({
  vue,
  pertinence,
  etat,
  actif,
  commandes: c,
  socle,
  graphiques,
}: {
  vue: VueEtude;
  pertinence?: ReturnType<typeof usePertinence>;
  etat: EtatEtude;
  actif: string;
  commandes: Commandes;
  socle: ReactNode;
  graphiques: ReactNode;
}) {
  const [choix, selection] = useState('');
  const a = vue.ateliers.find((a) => a.id === actif);
  const objets = vue.ateliers.flatMap((a) => a.objets);
  const de = (k: GrcKind) => objets.filter((o) => o.kind === k);
  const parRef = new Map(objets.map((o) => [ref(o), o]));
  const nom = (v: unknown) => parRef.get(txt(v))?.name || 'À associer';
  const liens = (v: unknown) => (Array.isArray(v) ? v.map(nom).join(' · ') : '');
  const ajouter = (k: GrcKind) =>
    c.ajouter && (
      <button
        type="button"
        className="em-plus"
        title={GRC_LIBELLES_AJOUT[k]}
        aria-label={GRC_LIBELLES_AJOUT[k]}
        onClick={() => c.ajouter?.(k)}
      >
        +
      </button>
    );
  const panneau = (k: GrcKind, contenu: (o: ObjetEtude) => ReactNode, enPlus?: ReactNode) => (
    <section className="em-bloc">
      <header>
        <h3>
          {titres[k]} <small>{de(k).length}</small>
        </h3>
        {ajouter(k)}
      </header>
      {de(k).map((o) => (
        <div key={o.id} className="em-element">
          <button type="button" onClick={() => c.ouvrir(o.id)}>
            <strong>{o.name}</strong>
            {contenu(o)}
          </button>
        </div>
      ))}
      {!de(k).length && <p>Aucun élément</p>}
      {enPlus}
    </section>
  );
  const chemins = construireChemins(objets);
  const scenarios = lignes(objets);
  const courant = scenarios.find((l) => l.id === choix) ?? scenarios[0];
  const op = de('operational_scenario').find((o) => o.id === courant?.id);
  const lie = op && de('risk').find((r) => r.data.scenarioRef === ref(op));
  const niveau = (echelle: 'columns' | 'rows' | 'result', id: unknown, ancien?: unknown) =>
    id ? (pertinence?.[echelle].find((n) => n.id === id)?.label ?? 'À vérifier') : rang(ancien);
  const sources = de('sr_ov');
  const actionRisque = lie ? (
    <button onClick={() => c.ouvrir(lie.id)}>Voir le risque</button>
  ) : op && c.risque ? (
    <button onClick={() => c.risque?.(op)}>Créer le risque</button>
  ) : null;
  const numero = EBIOS_ATELIERS.findIndex((d) => d.id === actif);
  return (
    <div className="em">
      <header className="em-entete">
        <div>
          <button onClick={c.retour}>‹ Toutes les études</button>
          <h2>{vue.etude.name}</h2>
        </div>
        <div className="em-actions">
          {!!vue.etude.data.assessedAt && <small>Évaluée le {jourFr(txt(vue.etude.data.assessedAt))}</small>}
          {!!vue.etude.data.reviewAt && <small>Revue le {jourFr(txt(vue.etude.data.reviewAt))}</small>}
          <button onClick={c.fiche}>Fiche de l’étude</button>
          <button aria-pressed={actif === 'synthese'} onClick={() => c.choisir('synthese')}>
            Synthèse
          </button>
        </div>
      </header>
      <Parcours etat={etat} actif={actif} choisir={c.choisir} />
      {!a ? (
        <>
          <div className="em-actions">
            <button onClick={() => c.choisir('synthese')} aria-pressed={actif === 'synthese'}>
              Matrice et suivi
            </button>
            <button onClick={() => c.choisir('chemins')} aria-pressed={actif === 'chemins'}>
              Chemins stratégiques
            </button>
          </div>
          {graphiques}
        </>
      ) : (
        <>
          <header className="em-question">
            <h2>{questions[numero]}</h2>
            <div className="em-actions">
              {actif === 'a1' && c.ajouter && <button onClick={c.fiche}>Modifier le cadrage</button>}
              {actif === 'a2' && c.ajouter && <button onClick={c.bibliotheque}>Choisir dans la bibliothèque</button>}
              {actif === 'a3' && <button onClick={() => c.choisir('chemins')}>Vue des chemins</button>}
              {actif === 'a4' && ajouter('operational_scenario')}
              {actif === 'a5' && <button onClick={() => c.choisir('synthese')}>Voir la matrice</button>}
            </div>
          </header>
          {a.modifieDepuisValidation && (
            <Alert color="orange">
              Le contenu a changé depuis la dernière validation. Relisez cet atelier avant de le valider à nouveau.
            </Alert>
          )}
          {actif === 'a1' && (
            <>
              <div className="em-colonnes">
                {panneau('business_asset', (o) => (
                  <small>{txt(o.data.mission) || txt(o.data.description)}</small>
                ))}
                {panneau('support_asset', (o) => (
                  <small>{liens(o.data.businessAssetRefs) || txt(o.data.assetType)}</small>
                ))}
                {panneau('feared_event', (o) => (
                  <>
                    <small>{nom(o.data.businessAssetRef)}</small>
                    <b>{o.calcul.graviteCatalogue || rang(o.data.gravity, 'G')}</b>
                  </>
                ))}
              </div>
              <div className="em-bloc em-socle">{socle}</div>
            </>
          )}
          {actif === 'a2' && (
            <div className="em-partage">
              {panneau('risk_source', (o) => (
                <small>
                  {[o.calcul.bibliotheque ? 'Bibliothèque' : '', txt(o.data.category)].filter(Boolean).join(' · ')}
                </small>
              ))}
              <section className="em-bloc">
                <header>
                  <h3>
                    Couples source et objectif{' '}
                    <small>
                      {sources.filter((o) => o.data.retained).length} retenus sur {sources.length}
                    </small>
                  </h3>
                  {ajouter('sr_ov')}
                </header>
                <div className="em-table">
                  <table>
                    <thead>
                      <tr>
                        {[
                          'Source et objectif visé',
                          'Motivation',
                          'Ressources',
                          'Activité',
                          ...(pertinence ? ['Pertinence'] : []),
                          'Décision',
                        ].map((s) => (
                          <th key={s}>{s}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {sources.map((o) => (
                        <tr key={o.id}>
                          <td>
                            <button onClick={() => c.ouvrir(o.id)}>
                              <strong>{nom(o.data.sourceRef)}</strong>
                              <small>{txt(o.data.objective) || o.name}</small>
                            </button>
                            {o.calcul.sourceModifiee != null && (
                              <div>
                                Source modifiée · v{o.calcul.sourceModifiee}{' '}
                                {c.ajouter && <button onClick={() => c.relire(o)}>Marquer comme relue</button>}
                              </div>
                            )}
                          </td>
                          <td>{niveau('columns', o.data.motivationLevel, o.data.motivation)}</td>
                          <td>{niveau('rows', o.data.resourcesLevel, o.data.resources)}</td>
                          <td>{rang(o.data.activity)}</td>
                          {pertinence && <td>{niveau('result', o.data.relevanceLevel)}</td>}
                          <td>
                            <b data-retient={!!o.data.retained}>{o.data.retained ? 'Retenu' : 'Non retenu'}</b>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {!sources.length && <p>Associez une source à un objectif visé.</p>}
              </section>
            </div>
          )}
          {actif === 'a3' && (
            <div className="em-partage">
              {panneau('ecosystem_party', (o) => (
                <>
                  <small>{txt(o.data.category)}</small>
                  <b>{o.calcul.menace == null ? 'À évaluer' : 'Menace ' + o.calcul.menace.toLocaleString('fr-FR')}</b>
                </>
              ))}
              <section className="em-bloc">
                <header>
                  <h3>Scénarios stratégiques</h3>
                  {ajouter('strategic_scenario')}
                </header>
                {chemins.chemins.map((ch) => (
                  <button className="em-chemin" key={ch.ref} onClick={() => c.ouvrir(ch.ref.slice(7))}>
                    <strong>{ch.nom}</strong>
                    <small>{ch.gravite}</small>
                    <span className="em-trace">
                      {[
                        ch.source ? nom(ch.source) : 'Source à préciser',
                        ...(ch.parties.length ? [ch.parties.map(nom).join(' · ')] : []),
                        ch.evenements.map(nom).join(' · ') || 'Événement à préciser',
                      ].map((n, i) => (
                        <span key={i}>{n}</span>
                      ))}
                    </span>
                    {!!ch.manques.length && <small>{ch.manques.join(' · ')}</small>}
                  </button>
                ))}
                {!chemins.chemins.length && <p>Reliez un couple retenu à un événement redouté.</p>}
              </section>
            </div>
          )}
          {actif === 'a4' && (
            <section className="em-bloc">
              <div className="em-phases">
                {PHASES_MODE_OPERATOIRE.map((p) => (
                  <strong key={p.id}>{p.label}</strong>
                ))}
              </div>
              {de('operational_scenario').map((o, i) => {
                const l = scenarios.find((s) => s.id === o.id);
                const { protection } = etapesModeOperatoire(o.data);
                return (
                  <button key={o.id} className="em-mode" onClick={() => c.ouvrir(o.id)}>
                    <span className="em-mode-titre">
                      <strong>
                        {i + 1} · {o.name}
                      </strong>
                      <small>{nom(o.data.strategicScenarioRef)}</small>
                      <b>{l?.vraisemblanceTexte}</b>
                    </span>
                    <span className="em-trace">
                      {PHASES_MODE_OPERATOIRE.map((p) => {
                        const mesures = o.data[p.mesures];
                        return (
                          <span key={p.id}>
                            <small className="em-phase">{p.label}</small>
                            {txt(o.data[p.etape]) || 'À préciser'}
                            {Array.isArray(mesures) && mesures.length > 0 && (
                              <small>
                                {mesures.length} {mesures.length === 1 ? 'mesure' : 'mesures'}
                              </small>
                            )}
                          </span>
                        );
                      })}
                    </span>
                    {protection > 0 && (
                      <small>
                        {protection} {protection === 1 ? 'mesure de protection' : 'mesures de protection'}
                      </small>
                    )}
                    {!!o.data.attackSequence && <small>{txt(o.data.attackSequence)}</small>}
                  </button>
                );
              })}
              {!scenarios.length && (
                <p>Ajoutez un mode opératoire pour décrire les étapes et estimer la vraisemblance.</p>
              )}
            </section>
          )}
          {actif === 'a5' && (
            <>
              <div className="em-partage">
                <section className="em-bloc">
                  <header>
                    <h3>Gravité et vraisemblance</h3>
                  </header>
                  <div className="em-matrice">
                    {[4, 3, 2, 1].map((g) => (
                      <div key={g} data-gravite={g}>
                        <small>G{g}</small>
                        {[1, 2, 3, 4].map((v) => (
                          <span key={v}>
                            {scenarios.map((l, i) =>
                              l.gravite === g && l.vraisemblance === v ? (
                                <button
                                  key={l.id}
                                  title={l.nom}
                                  aria-label={l.nom}
                                  aria-pressed={l === courant}
                                  onClick={() => selection(l.id)}
                                >
                                  S{i + 1}
                                </button>
                              ) : null,
                            )}
                          </span>
                        ))}
                      </div>
                    ))}
                    <div>
                      <small />
                      {[1, 2, 3, 4].map((v) => (
                        <small key={v}>V{v}</small>
                      ))}
                    </div>
                  </div>
                  <small>Couleur par gravité · G1 à G4</small>
                  {scenarios.some((l) => !l.gravite || !l.vraisemblance) && (
                    <small>Les scénarios sans double cotation G et V restent dans la liste.</small>
                  )}
                </section>
                <section className="em-bloc">
                  <header>
                    <h3>Scénarios opérationnels</h3>
                    <div className="em-actions">{actionRisque}</div>
                  </header>
                  {scenarios.map((l, i) => (
                    <button
                      className="em-scenario"
                      key={l.id}
                      aria-pressed={l === courant}
                      onClick={() => selection(l.id)}
                    >
                      <b>S{i + 1}</b>
                      <strong>{l.nom}</strong>
                      <small>
                        {l.graviteTexte} · {l.vraisemblanceTexte}
                      </small>
                    </button>
                  ))}
                  {courant ? (
                    <div className="em-actions">
                      <button onClick={() => c.ouvrir(courant.id)}>Détail du scénario</button>
                      {lie && c.ajouter && (
                        <button onClick={() => c.ajouter?.('treatment', { riskRefs: [ref(lie)] })}>
                          + Prévoir un traitement
                        </button>
                      )}
                    </div>
                  ) : (
                    <p>Les scénarios de l’atelier 4 apparaîtront ici.</p>
                  )}
                </section>
              </div>
              <div className="em-colonnes">
                {panneau('risk', (o) => (
                  <small>
                    {libelleOptionTraitement(o.data.strategy)}{' '}
                    {o.data.reviewAt ? ' · ' + jourFr(txt(o.data.reviewAt)) : ''}
                  </small>
                ))}
                {panneau('treatment', (o) => (
                  <>
                    <small>
                      {liens(o.data.riskRefs)} · {libelleOptionTraitement(o.data.strategy)}
                    </small>
                    <small>
                      {txt(o.data.expectedEffect)}{' '}
                      {o.data.reviewAt ? ' · Revue le ' + jourFr(txt(o.data.reviewAt)) : ''}
                    </small>
                  </>
                ))}
              </div>
            </>
          )}
          <footer className="em-pied">
            <details>
              <summary>{a.valide ? '✓ Atelier validé' : 'Consignes et validations'}</summary>
              <p>{a.aide}</p>
              {a.validations.map((v, i) => (
                <p key={i}>
                  {jourFr(v.date)} · {v.by}
                  {v.sourceVersion !== vue.etude.version ? ' · version antérieure' : ''}
                </p>
              ))}
            </details>
            <div className="em-actions">
              {!a.valide && c.valider && <button onClick={c.valider}>Valider l’atelier</button>}
              <Button onClick={() => c.choisir(EBIOS_ATELIERS[numero + 1]?.id ?? 'synthese')}>
                {numero === 4 ? 'Synthèse' : 'Atelier suivant'} →
              </Button>
            </div>
          </footer>
        </>
      )}
    </div>
  );
}
